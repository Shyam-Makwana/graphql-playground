// Runs against a live server: BASE=http://localhost:5185 by default. Tests run in order; the rate limit tests go last.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE ?? 'http://localhost:5185';
const gql = async (query, variables, headers = {}) => {
  const res = await fetch(`${BASE}/api/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/graphql-response+json', ...headers }, body: JSON.stringify({ query, variables }) });
  return { status: res.status, body: await res.json(), headers: res.headers };
};
const codes = (body) => (body.errors ?? []).map((e) => e.extensions?.code);
const isLocal = /localhost|127\.0\.0\.1/.test(BASE);

test('resets the sample data first (local only)', { skip: !isLocal }, async () => {
  const res = await fetch(`${BASE}/cdn-cgi/handler/scheduled?cron=0+0+*+*+*`);
  assert.equal(res.status, 200);
  const { body } = await gql('{ stats { games reviews authors studios } }');
  assert.deepEqual(body.data.stats, { games: 24, reviews: 64, authors: 10, studios: 20 });
});

test('lists games with only the requested fields', async () => {
  const { status, body } = await gql('{ games(limit: 3) { title } }');
  assert.equal(status, 200);
  assert.equal(body.data.games.length, 3);
  assert.deepEqual(Object.keys(body.data.games[0]), ['title']);
});

test('follows nested relationships', async () => {
  const { body } = await gql('{ game(id: "3") { title studio { name } reviewCount reviews(limit: 2, orderBy: HIGHEST) { rating author { handle } } } }');
  const g = body.data.game;
  assert.equal(g.title, 'Elden Ring');
  assert.equal(g.studio.name, 'FromSoftware');
  assert.equal(g.reviews.length, 2);
  assert.ok(g.reviews[0].rating >= g.reviews[1].rating);
});

test('filters by enum and sorts by rating', async () => {
  const { body } = await gql('{ games(filter: { platform: SWITCH }, orderBy: TOP_RATED, limit: 50) { platforms averageRating } }');
  assert.ok(body.data.games.length > 0);
  assert.ok(body.data.games.every((g) => g.platforms.includes('SWITCH')));
  const r = body.data.games.map((g) => g.averageRating).filter((x) => x != null);
  assert.deepEqual(r, [...r].sort((a, b) => b - a));
});

test('accepts variables', async () => {
  const { body } = await gql('query ($id: ID!) { game(id: $id) { title } }', { id: '10' });
  assert.equal(body.data.game.title, "Baldur's Gate 3");
});

test('search returns a union of types', async () => {
  const { body } = await gql('{ search(term: "ma") { __typename ... on Game { title } ... on Author { handle } ... on Studio { name } } }');
  const kinds = new Set(body.data.search.map((r) => r.__typename));
  assert.ok(kinds.has('Game') && kinds.has('Author') && kinds.has('Studio'));
});

test('cursor pagination walks pages without overlap', async () => {
  const q = 'query ($after: String) { reviewsConnection(first: 5, after: $after) { totalCount pageInfo { hasNextPage endCursor } edges { node { id } } } }';
  const p1 = (await gql(q, { after: null })).body.data.reviewsConnection;
  const p2 = (await gql(q, { after: p1.pageInfo.endCursor })).body.data.reviewsConnection;
  assert.equal(p1.edges.length, 5);
  assert.ok(p1.pageInfo.hasNextPage);
  const ids1 = p1.edges.map((e) => e.node.id);
  assert.ok(p2.edges.every((e) => !ids1.includes(e.node.id)));
  assert.ok(Number(p2.edges[0].node.id) < Number(ids1.at(-1)));
});

test('caps list limits at 50', async () => {
  const { body } = await gql('{ reviews(limit: 500) { id } }');
  assert.equal(body.data.reviews.length, 50);
});

test('rejects an unknown field before running', async () => {
  const { status, body } = await gql('{ games { rating } }');
  assert.equal(status, 400);
  assert.match(body.errors[0].message, /Cannot query field "rating"/);
});

test('rejects queries nested deeper than 8 levels', async () => {
  const deep = '{ game(id: "1") { reviews { author { reviews { game { reviews { author { reviews { game { title } } } } } } } } } }';
  const { body } = await gql(deep);
  assert.deepEqual(codes(body), ['QUERY_TOO_COMPLEX']);
});

test('allows the standard introspection query', async () => {
  const { getIntrospectionQuery } = await import('graphql');
  const { status, body } = await gql(getIntrospectionQuery());
  assert.equal(status, 200);
  assert.ok(body.data.__schema.types.length > 20);
});

test('caps runaway introspection nesting', async () => {
  const nest = (n) => (n === 0 ? 'name' : `name fields { type { ${nest(n - 1)} } }`);
  const { body } = await gql(`{ __type(name: "Game") { ${nest(8)} } }`);
  assert.ok(codes(body).includes('QUERY_TOO_COMPLEX'));
});

test('rejects more than 20 aliases', async () => {
  const q = `{ ${Array.from({ length: 21 }, (_, i) => `a${i}: stats { games }`).join(' ')} }`;
  const { body } = await gql(q);
  assert.ok(codes(body).includes('QUERY_TOO_COMPLEX'));
});

test('rejects a bad cursor', async () => {
  const { body } = await gql('{ reviewsConnection(after: "nope") { totalCount } }');
  assert.deepEqual(codes(body), ['BAD_USER_INPUT']);
});

test('invalid id is a clear input error', async () => {
  const { body } = await gql('{ game(id: "abc") { title } }');
  assert.deepEqual(codes(body), ['BAD_USER_INPUT']);
});

test('reports usage counts', async () => {
  const { body } = await gql('{ usage(days: 7) { day queries mutations topFields { field count } } }');
  assert.ok(Array.isArray(body.data.usage));
  assert.ok(body.data.usage[0].queries > 0);
});

test('meta endpoint returns counts and the next reset', async () => {
  const res = await fetch(`${BASE}/api/meta`);
  const m = await res.json();
  assert.equal(typeof m.games, 'number');
  assert.ok(new Date(m.nextResetAt).getTime() > Date.now());
});

let added;
test('addReview creates a review and updates the average', async () => {
  const before = (await gql('{ game(id: "6") { reviewCount } }')).body.data.game.reviewCount;
  const { body } = await gql('mutation ($input: AddReviewInput!) { addReview(input: $input) { id rating content game { reviewCount } author { handle } } }',
    { input: { gameId: '6', authorId: '4', rating: 7, content: '  Written by the test suite.  ' } });
  added = body.data.addReview;
  assert.equal(added.content, 'Written by the test suite.');
  assert.equal(added.game.reviewCount, before + 1);
  assert.equal(added.author.handle, 'priya');
});

test('updateReview changes only what is passed', async () => {
  const { body } = await gql(`mutation { updateReview(id: "${added.id}", input: { rating: 9 }) { rating content } }`);
  assert.deepEqual(body.data.updateReview, { rating: 9, content: 'Written by the test suite.' });
});

test('addReview validates input', async () => {
  const { body } = await gql('mutation { addReview(input: { gameId: "999", authorId: "1", rating: 11, content: "Too good" }) { id } }');
  assert.deepEqual(codes(body), ['BAD_USER_INPUT']);
});

test('deleteReview removes it, then reports NOT_FOUND', async () => {
  const first = await gql(`mutation { deleteReview(id: "${added.id}") }`);
  assert.equal(first.body.data.deleteReview, added.id);
  const again = await gql(`mutation { deleteReview(id: "${added.id}") }`);
  assert.deepEqual(codes(again.body), ['NOT_FOUND']);
});

test('addAuthor rejects a taken handle', async () => {
  const { body } = await gql('mutation { addAuthor(input: { name: "Another Bob", handle: "bob" }) { id } }');
  assert.deepEqual(codes(body), ['CONFLICT']);
});

test('mutations are rate limited with HTTP 429', async () => {
  let hit;
  // The edge limiter is approximate per location, so allow some slack past the limit of 10.
  for (let i = 0; i < 40 && !hit; i++) {
    const r = await gql('mutation { deleteReview(id: "99999") }');
    if (r.status === 429) hit = r;
  }
  assert.ok(hit, 'expected a 429 within 40 mutations');
  assert.deepEqual(codes(hit.body), ['RATE_LIMITED']);
  const q = await gql('{ stats { games } }');
  assert.equal(q.status, 200, 'queries still work while mutations are limited');
});

test('all requests are rate limited at 90 a minute', { skip: process.env.SKIP_REQUEST_LIMIT === '1' }, async () => {
  let hit;
  for (let i = 0; i < 100 && !hit; i++) {
    const r = await fetch(`${BASE}/api/health`);
    if (r.status === 429) hit = r;
  }
  assert.ok(hit, 'expected a 429 within 100 requests');
  assert.equal(hit.headers.get('retry-after'), '60');
});
