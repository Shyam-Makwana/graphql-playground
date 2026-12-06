import { GraphQLError, GraphQLScalarType, Kind } from 'graphql';
import { ratingOf, type AuthorRow, type GameRow, type Loaders, type ReviewRow, type StudioRow } from './db';
import { CAPS, clampLimit, nextReset } from './limits';

export type Ctx = { db: D1Database; loaders: Loaders };

const PLATFORMS = { SWITCH: 'Switch', PS5: 'PS5', XBOX: 'Xbox', PC: 'PC', MOBILE: 'Mobile' } as const;
const REVIEW_SORT: Record<string, (a: ReviewRow, b: ReviewRow) => number> = {
  NEWEST: (a, b) => b.id - a.id,
  OLDEST: (a, b) => a.id - b.id,
  HIGHEST: (a, b) => b.rating - a.rating || b.id - a.id,
  LOWEST: (a, b) => a.rating - b.rating || b.id - a.id,
};
const REVIEW_SQL: Record<string, string> = { NEWEST: 'id DESC', OLDEST: 'id ASC', HIGHEST: 'rating DESC, id DESC', LOWEST: 'rating ASC, id DESC' };
const GAME_SQL: Record<string, string> = {
  TITLE: 'g.title COLLATE NOCASE ASC',
  NEWEST: 'g.release_year DESC, g.title',
  OLDEST: 'g.release_year ASC, g.title',
  TOP_RATED: 'AVG(r.rating) IS NULL, AVG(r.rating) DESC, g.title',
  MOST_REVIEWED: 'COUNT(r.id) DESC, g.title',
};

const err = (message: string, code: string) => new GraphQLError(message, { extensions: { code } });
const id = (v: string | number, what: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw err(`"${v}" is not a valid ${what} id.`, 'BAD_USER_INPUT');
  return n;
};
const text = (v: string, field: string, min: number, max: number) => {
  const t = v.trim();
  if (t.length < min || t.length > max) throw err(`${field} must be between ${min} and ${max} characters.`, 'BAD_USER_INPUT');
  return t;
};
const rating = (n: number) => {
  if (!Number.isInteger(n) || n < 1 || n > 10) throw err('rating must be a whole number from 1 to 10.', 'BAD_USER_INPUT');
  return n;
};
const mustFind = async <T>(p: Promise<T | null>, what: string, key: string | number) => {
  const row = await p;
  if (!row) throw err(`No ${what} with id ${key}.`, 'NOT_FOUND');
  return row;
};
const count = async (db: D1Database, table: string) => (await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())!.n;
const capCheck = async (db: D1Database, table: keyof typeof CAPS) => {
  if ((await count(db, table)) >= CAPS[table]) throw err(`The sample data already has ${CAPS[table]} ${table}. It resets every night at 00:00 UTC.`, 'LIMIT_REACHED');
};
const encodeCursor = (n: number) => btoa(`review:${n}`);
const decodeCursor = (c: string) => {
  const m = /^review:(\d+)$/.exec((() => { try { return atob(c); } catch { return ''; } })());
  if (!m) throw err('after is not a valid cursor. Use pageInfo.endCursor from a previous page.', 'BAD_USER_INPUT');
  return Number(m[1]);
};

const DateTime = new GraphQLScalarType({
  name: 'DateTime',
  serialize: (v) => new Date(v as string).toISOString(),
  parseValue: (v) => {
    const d = new Date(v as string);
    if (Number.isNaN(d.getTime())) throw err('DateTime must be an ISO 8601 string.', 'BAD_USER_INPUT');
    return d.toISOString();
  },
  parseLiteral: (ast) => {
    if (ast.kind !== Kind.STRING || Number.isNaN(new Date(ast.value).getTime())) throw err('DateTime must be an ISO 8601 string.', 'BAD_USER_INPUT');
    return new Date(ast.value).toISOString();
  },
});

export const resolvers = {
  DateTime,
  Platform: PLATFORMS,

  SearchResult: {
    __resolveType: (o: { __type: string }) => o.__type,
  },

  Studio: {
    games: (s: StudioRow, _: unknown, { loaders }: Ctx) => loaders.gamesByStudio(s.id),
    gameCount: async (s: StudioRow, _: unknown, { loaders }: Ctx) => (await loaders.gamesByStudio(s.id)).length,
  },

  Game: {
    releaseYear: (g: GameRow) => g.release_year,
    platforms: (g: GameRow) => JSON.parse(g.platforms),
    platform: (g: GameRow) => JSON.parse(g.platforms),
    studio: (g: GameRow, _: unknown, { loaders }: Ctx) => loaders.studio(g.studio_id),
    averageRating: async (g: GameRow, _: unknown, { loaders }: Ctx) => ratingOf(await loaders.gameRating(g.id)).avg,
    reviewCount: async (g: GameRow, _: unknown, { loaders }: Ctx) => ratingOf(await loaders.gameRating(g.id)).count,
    reviews: async (g: GameRow, a: { limit: number; orderBy: string }, { loaders }: Ctx) =>
      [...(await loaders.reviewsByGame(g.id))].sort(REVIEW_SORT[a.orderBy]).slice(0, clampLimit(a.limit, 10)),
  },

  Author: {
    verified: (a: AuthorRow) => a.verified === 1,
    joinedAt: (a: AuthorRow) => a.joined_at,
    averageRating: async (a: AuthorRow, _: unknown, { loaders }: Ctx) => ratingOf(await loaders.authorRating(a.id)).avg,
    reviewCount: async (a: AuthorRow, _: unknown, { loaders }: Ctx) => ratingOf(await loaders.authorRating(a.id)).count,
    reviews: async (a: AuthorRow, args: { limit: number; orderBy: string }, { loaders }: Ctx) =>
      [...(await loaders.reviewsByAuthor(a.id))].sort(REVIEW_SORT[args.orderBy]).slice(0, clampLimit(args.limit, 10)),
  },

  Review: {
    createdAt: (r: ReviewRow) => r.created_at,
    game: (r: ReviewRow, _: unknown, { loaders }: Ctx) => loaders.game(r.game_id),
    author: (r: ReviewRow, _: unknown, { loaders }: Ctx) => loaders.author(r.author_id),
  },

  Query: {
    async games(_: unknown, a: { filter?: { search?: string; genre?: string; platform?: string; studioId?: string; releasedAfter?: number }; orderBy: string; limit: number; offset: number }, { db }: Ctx) {
      const where: string[] = [];
      const binds: (string | number)[] = [];
      const f = a.filter ?? {};
      if (f.search) { where.push('g.title LIKE ?'); binds.push(`%${f.search.slice(0, 60)}%`); }
      if (f.genre) { where.push('g.genre = ? COLLATE NOCASE'); binds.push(f.genre); }
      if (f.platform) { where.push('EXISTS (SELECT 1 FROM json_each(g.platforms) WHERE value = ?)'); binds.push(f.platform); }
      if (f.studioId) { where.push('g.studio_id = ?'); binds.push(id(f.studioId, 'studio')); }
      if (f.releasedAfter != null) { where.push('g.release_year > ?'); binds.push(f.releasedAfter); }
      const sql = `SELECT g.* FROM games g LEFT JOIN reviews r ON r.game_id = g.id ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        GROUP BY g.id ORDER BY ${GAME_SQL[a.orderBy]} LIMIT ? OFFSET ?`;
      return (await db.prepare(sql).bind(...binds, clampLimit(a.limit), Math.max(0, a.offset)).all<GameRow>()).results;
    },
    game: (_: unknown, a: { id: string }, { loaders }: Ctx) => loaders.game(id(a.id, 'game')),
    studios: async (_: unknown, __: unknown, { db }: Ctx) => (await db.prepare('SELECT * FROM studios ORDER BY name').all<StudioRow>()).results,
    studio: (_: unknown, a: { id: string }, { loaders }: Ctx) => loaders.studio(id(a.id, 'studio')),
    async authors(_: unknown, a: { verified?: boolean | null }, { db }: Ctx) {
      const q = a.verified == null ? db.prepare('SELECT * FROM authors ORDER BY name') : db.prepare('SELECT * FROM authors WHERE verified = ? ORDER BY name').bind(a.verified ? 1 : 0);
      return (await q.all<AuthorRow>()).results;
    },
    author: (_: unknown, a: { id: string }, { loaders }: Ctx) => loaders.author(id(a.id, 'author')),
    async reviews(_: unknown, a: { gameId?: string; authorId?: string; minRating?: number; orderBy: string; limit: number; offset: number }, { db }: Ctx) {
      const where: string[] = [];
      const binds: number[] = [];
      if (a.gameId) { where.push('game_id = ?'); binds.push(id(a.gameId, 'game')); }
      if (a.authorId) { where.push('author_id = ?'); binds.push(id(a.authorId, 'author')); }
      if (a.minRating != null) { where.push('rating >= ?'); binds.push(a.minRating); }
      const sql = `SELECT * FROM reviews ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${REVIEW_SQL[a.orderBy]} LIMIT ? OFFSET ?`;
      return (await db.prepare(sql).bind(...binds, clampLimit(a.limit), Math.max(0, a.offset)).all<ReviewRow>()).results;
    },
    review: async (_: unknown, a: { id: string }, { db }: Ctx) => db.prepare('SELECT * FROM reviews WHERE id = ?').bind(id(a.id, 'review')).first<ReviewRow>(),
    async reviewsConnection(_: unknown, a: { first: number; after?: string; gameId?: string }, { db }: Ctx) {
      const first = clampLimit(a.first, 10);
      const where: string[] = [];
      const binds: number[] = [];
      if (a.gameId) { where.push('game_id = ?'); binds.push(id(a.gameId, 'game')); }
      const total = (await db.prepare(`SELECT COUNT(*) AS n FROM reviews ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`).bind(...binds).first<{ n: number }>())!.n;
      if (a.after) { where.push('id < ?'); binds.push(decodeCursor(a.after)); }
      const rows = (await db.prepare(`SELECT * FROM reviews ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY id DESC LIMIT ?`).bind(...binds, first + 1).all<ReviewRow>()).results;
      const page = rows.slice(0, first);
      return {
        totalCount: total,
        edges: page.map((r) => ({ cursor: encodeCursor(r.id), node: r })),
        pageInfo: { hasNextPage: rows.length > first, endCursor: page.length ? encodeCursor(page[page.length - 1].id) : null },
      };
    },
    async search(_: unknown, a: { term: string }, { db }: Ctx) {
      const term = a.term.trim().slice(0, 60);
      if (term.length < 2) throw err('term must be at least 2 characters.', 'BAD_USER_INPUT');
      const like = `%${term}%`;
      const [games, studios, authors] = await db.batch([
        db.prepare('SELECT * FROM games WHERE title LIKE ? ORDER BY title LIMIT 10').bind(like),
        db.prepare('SELECT * FROM studios WHERE name LIKE ? ORDER BY name LIMIT 10').bind(like),
        db.prepare('SELECT * FROM authors WHERE name LIKE ? OR handle LIKE ? ORDER BY name LIMIT 10').bind(like, like),
      ]);
      return [
        ...(games.results as GameRow[]).map((r) => ({ ...r, __type: 'Game' })),
        ...(studios.results as StudioRow[]).map((r) => ({ ...r, __type: 'Studio' })),
        ...(authors.results as AuthorRow[]).map((r) => ({ ...r, __type: 'Author' })),
      ];
    },
    genres: async (_: unknown, __: unknown, { db }: Ctx) => (await db.prepare('SELECT DISTINCT genre FROM games ORDER BY genre').all<{ genre: string }>()).results.map((r) => r.genre),
    platforms: () => Object.values(PLATFORMS),
    async stats(_: unknown, __: unknown, { db }: Ctx) {
      const row = await db.prepare(`SELECT (SELECT COUNT(*) FROM games) AS games, (SELECT COUNT(*) FROM studios) AS studios,
        (SELECT COUNT(*) FROM authors) AS authors, (SELECT COUNT(*) FROM reviews) AS reviews, (SELECT ROUND(AVG(rating), 2) FROM reviews) AS averageRating`).first();
      return { ...row, nextResetAt: nextReset() };
    },
    async usage(_: unknown, a: { days: number }, { db }: Ctx) {
      const days = Math.max(1, Math.min(30, a.days));
      const since = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
      const { results } = await db.prepare('SELECT day, kind, operation, count FROM usage_daily WHERE day >= ? ORDER BY day DESC, count DESC').bind(since).all<{ day: string; kind: string; operation: string; count: number }>();
      const byDay = new Map<string, { day: string; queries: number; mutations: number; fields: Map<string, number> }>();
      for (const r of results) {
        const d = byDay.get(r.day) ?? { day: r.day, queries: 0, mutations: 0, fields: new Map() };
        if (r.operation === '*') d[r.kind === 'mutation' ? 'mutations' : 'queries'] += r.count;
        else d.fields.set(r.operation, (d.fields.get(r.operation) ?? 0) + r.count);
        byDay.set(r.day, d);
      }
      return [...byDay.values()].map((d) => ({
        day: d.day, queries: d.queries, mutations: d.mutations,
        topFields: [...d.fields].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([field, n]) => ({ field, count: n })),
      }));
    },
  },

  Mutation: {
    async addReview(_: unknown, { input }: { input: { gameId: string; authorId: string; rating: number; content: string } }, { db, loaders }: Ctx) {
      const gameId = id(input.gameId, 'game');
      const authorId = id(input.authorId, 'author');
      const r = rating(input.rating);
      const content = text(input.content, 'content', 3, 500);
      await mustFind(loaders.game(gameId), 'game', gameId);
      await mustFind(loaders.author(authorId), 'author', authorId);
      await capCheck(db, 'reviews');
      return db.prepare('INSERT INTO reviews (game_id, author_id, rating, content, created_at) VALUES (?, ?, ?, ?, ?) RETURNING *')
        .bind(gameId, authorId, r, content, new Date().toISOString()).first<ReviewRow>();
    },
    async updateReview(_: unknown, a: { id: string; input: { rating?: number | null; content?: string | null } }, { db }: Ctx) {
      const reviewId = id(a.id, 'review');
      const existing = await mustFind(db.prepare('SELECT * FROM reviews WHERE id = ?').bind(reviewId).first<ReviewRow>(), 'review', reviewId);
      if (a.input.rating == null && a.input.content == null) throw err('Pass rating, content, or both.', 'BAD_USER_INPUT');
      const r = a.input.rating == null ? existing.rating : rating(a.input.rating);
      const content = a.input.content == null ? existing.content : text(a.input.content, 'content', 3, 500);
      return db.prepare('UPDATE reviews SET rating = ?, content = ? WHERE id = ? RETURNING *').bind(r, content, reviewId).first<ReviewRow>();
    },
    async deleteReview(_: unknown, a: { id: string }, { db }: Ctx) {
      const reviewId = id(a.id, 'review');
      const res = await db.prepare('DELETE FROM reviews WHERE id = ?').bind(reviewId).run();
      if (!res.meta.changes) throw err(`No review with id ${reviewId}.`, 'NOT_FOUND');
      return String(reviewId);
    },
    async addGame(_: unknown, { input }: { input: { title: string; studioId: string; genre: string; releaseYear: number; platforms: string[]; summary?: string | null } }, { db, loaders }: Ctx) {
      const studioId = id(input.studioId, 'studio');
      const title = text(input.title, 'title', 1, 80);
      const genre = text(input.genre, 'genre', 2, 30);
      const summary = text(input.summary ?? '', 'summary', 0, 200);
      const year = input.releaseYear;
      if (!Number.isInteger(year) || year < 1958 || year > new Date().getUTCFullYear() + 2) throw err('releaseYear must be a real year.', 'BAD_USER_INPUT');
      if (!input.platforms.length) throw err('platforms needs at least one platform.', 'BAD_USER_INPUT');
      await mustFind(loaders.studio(studioId), 'studio', studioId);
      await capCheck(db, 'games');
      return db.prepare('INSERT INTO games (title, studio_id, genre, release_year, platforms, summary) VALUES (?, ?, ?, ?, ?, ?) RETURNING *')
        .bind(title, studioId, genre, year, JSON.stringify([...new Set(input.platforms)]), summary).first<GameRow>();
    },
    async addAuthor(_: unknown, { input }: { input: { name: string; handle: string } }, { db }: Ctx) {
      const name = text(input.name, 'name', 2, 40);
      const handle = input.handle.trim().toLowerCase();
      if (!/^[a-z0-9_]{2,20}$/.test(handle)) throw err('handle must be 2 to 20 letters, numbers or underscores.', 'BAD_USER_INPUT');
      if (await db.prepare('SELECT 1 FROM authors WHERE handle = ?').bind(handle).first()) throw err(`The handle "${handle}" is taken.`, 'CONFLICT');
      await capCheck(db, 'authors');
      return db.prepare('INSERT INTO authors (name, handle, verified, joined_at) VALUES (?, ?, 0, ?) RETURNING *').bind(name, handle, new Date().toISOString()).first<AuthorRow>();
    },
  },
};
