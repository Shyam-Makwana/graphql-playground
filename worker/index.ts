import { Hono } from 'hono';
import { createSchema, createYoga, type Plugin } from 'graphql-yoga';
import { GraphQLError, Kind, getOperationAST } from 'graphql';
import { makeLoaders, type Env } from './db';
import { costRule, MAX_BODY_BYTES, nextReset } from './limits';
import { resolvers, type Ctx } from './resolvers';
import { seedSql } from './seed-data';
import { typeDefs } from './typeDefs';

type ServerCtx = { env: Env; ctx: ExecutionContext; ip: string };

const today = () => new Date().toISOString().slice(0, 10);

function recordUsage(env: Env, kind: string, fields: string[]) {
  const stmt = env.DB.prepare('INSERT INTO usage_daily (day, kind, operation, count) VALUES (?, ?, ?, 1) ON CONFLICT (day, kind, operation) DO UPDATE SET count = count + 1');
  const day = today();
  return env.DB.batch([stmt.bind(day, kind, '*'), ...fields.map((f) => stmt.bind(day, kind, f))]);
}

/** Counts each operation by its top level schema fields, and rate limits mutations per IP. */
const guard: Plugin<ServerCtx> = {
  onValidate({ addValidationRule }) {
    addValidationRule(costRule);
  },
  async onExecute({ args }) {
    const op = getOperationAST(args.document, args.operationName);
    if (!op) return;
    const { env, ctx, ip } = args.contextValue as unknown as ServerCtx;
    const kind = op.operation;
    if (kind === 'mutation') {
      const { success } = await env.MUTATION_LIMIT.limit({ key: ip });
      if (!success) throw new GraphQLError('Too many changes. You can run 10 mutations a minute. Try again shortly.', { extensions: { code: 'RATE_LIMITED', http: { status: 429, headers: { 'Retry-After': '60' } } } });
    }
    const fields = op.selectionSet.selections.flatMap((s) => (s.kind === Kind.FIELD && !s.name.value.startsWith('__') ? [s.name.value] : []));
    const introspection = fields.length === 0;
    if (!introspection) ctx.waitUntil(recordUsage(env, kind, [...new Set(fields)].slice(0, 10)).catch(() => undefined));
  },
};

const yoga = createYoga<ServerCtx, Ctx>({
  schema: createSchema<ServerCtx & Ctx>({ typeDefs, resolvers }),
  graphqlEndpoint: '/api/graphql',
  graphiql: false,
  landingPage: false,
  plugins: [guard],
  context: ({ env }) => ({ db: env.DB, loaders: makeLoaders(env.DB) }),
});

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', async (c, next) => {
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  const { success } = await c.env.REQUEST_LIMIT.limit({ key: ip });
  if (!success) {
    return c.json({ errors: [{ message: 'Too many requests. The limit is 90 a minute. Try again shortly.', extensions: { code: 'RATE_LIMITED' } }] }, 429, { 'Retry-After': '60' });
  }
  if (Number(c.req.header('content-length') ?? 0) > MAX_BODY_BYTES) {
    return c.json({ errors: [{ message: 'Request body is too large. The limit is 80 KB.', extensions: { code: 'PAYLOAD_TOO_LARGE' } }] }, 413);
  }
  await next();
});

app.get('/api/health', (c) => c.json({ ok: true }));
app.get('/api/meta', async (c) => {
  const db = c.env.DB;
  const [counts, usage] = await db.batch<Record<string, number>>([
    db.prepare('SELECT (SELECT COUNT(*) FROM games) AS games, (SELECT COUNT(*) FROM studios) AS studios, (SELECT COUNT(*) FROM authors) AS authors, (SELECT COUNT(*) FROM reviews) AS reviews'),
    db.prepare("SELECT COALESCE(SUM(CASE WHEN kind = 'mutation' THEN 0 ELSE count END), 0) AS queries, COALESCE(SUM(CASE WHEN kind = 'mutation' THEN count ELSE 0 END), 0) AS mutations FROM usage_daily WHERE day = ? AND operation = '*'").bind(today()),
  ]);
  return c.json({ ...counts.results[0], today: usage.results[0], nextResetAt: nextReset() }, 200, { 'Cache-Control': 'no-store' });
});
app.on(['GET', 'POST', 'OPTIONS'], '/api/graphql', (c) =>
  yoga.handleRequest(c.req.raw as unknown as Parameters<typeof yoga.handleRequest>[0], { env: c.env, ctx: c.executionCtx as unknown as ExecutionContext, ip: c.req.header('cf-connecting-ip') ?? 'local' }) as Promise<Response>);
app.get('/api/schema.graphql', (c) => c.text(typeDefs.trim() + '\n', 200, { 'Cache-Control': 'public, max-age=300' }));
app.all('/api/*', (c) => c.json({ errors: [{ message: 'Not found. The GraphQL endpoint is /api/graphql.' }] }, 404));

export async function resetData(env: Env) {
  const db = env.DB;
  await db.batch(seedSql().map((s) => db.prepare(s)));
  await db.prepare('DELETE FROM usage_daily WHERE day < ?').bind(new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10)).run();
}

export default {
  fetch: app.fetch,
  scheduled(_event, env, ctx) {
    ctx.waitUntil(resetData(env));
  },
} satisfies ExportedHandler<Env>;
