export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  REQUEST_LIMIT: RateLimit;
  MUTATION_LIMIT: RateLimit;
};

export type StudioRow = { id: number; name: string; country: string; founded: number };
export type GameRow = { id: number; title: string; studio_id: number; genre: string; release_year: number; platforms: string; summary: string };
export type AuthorRow = { id: number; name: string; handle: string; verified: number; joined_at: string };
export type ReviewRow = { id: number; game_id: number; author_id: number; rating: number; content: string; created_at: string };
export type RatingRow = { key: number; count: number; avg: number | null };

/** Collects keys asked for in the same tick and loads them with one query. */
function loader<K, V>(batch: (keys: K[]) => Promise<Map<K, V>>, empty: V) {
  const cache = new Map<K, Promise<V>>();
  let queue: { key: K; resolve: (v: V) => void; reject: (e: unknown) => void }[] = [];
  return (key: K) => {
    const hit = cache.get(key);
    if (hit) return hit;
    const p = new Promise<V>((resolve, reject) => {
      if (queue.push({ key, resolve, reject }) > 1) return;
      queueMicrotask(async () => {
        const jobs = queue;
        queue = [];
        try {
          const found = await batch([...new Set(jobs.map((j) => j.key))]);
          for (const j of jobs) j.resolve(found.get(j.key) ?? empty);
        } catch (e) {
          for (const j of jobs) j.reject(e);
        }
      });
    });
    cache.set(key, p);
    return p;
  };
}

const marks = (n: number) => Array(n).fill('?').join(', ');

async function byIds<T extends { id: number }>(db: D1Database, table: string, ids: number[]) {
  const { results } = await db.prepare(`SELECT * FROM ${table} WHERE id IN (${marks(ids.length)})`).bind(...ids).all<T>();
  return new Map(results.map((r) => [r.id, r] as [number, T | null]));
}

async function groupBy<T extends Record<string, unknown>>(db: D1Database, sql: string, col: keyof T, ids: number[]) {
  const { results } = await db.prepare(sql.replace('$IDS', marks(ids.length))).bind(...ids).all<T>();
  const map = new Map<number, T[]>();
  for (const r of results) {
    const k = r[col] as number;
    map.set(k, [...(map.get(k) ?? []), r]);
  }
  return map;
}

async function ratings(db: D1Database, col: 'game_id' | 'author_id', ids: number[]) {
  const sql = `SELECT ${col} AS key, COUNT(*) AS count, AVG(rating) AS avg FROM reviews WHERE ${col} IN (${marks(ids.length)}) GROUP BY ${col}`;
  const { results } = await db.prepare(sql).bind(...ids).all<RatingRow>();
  return new Map(results.map((r) => [r.key, r]));
}

export function makeLoaders(db: D1Database) {
  return {
    studio: loader<number, StudioRow | null>((ids) => byIds(db, 'studios', ids), null),
    game: loader<number, GameRow | null>((ids) => byIds(db, 'games', ids), null),
    author: loader<number, AuthorRow | null>((ids) => byIds(db, 'authors', ids), null),
    gamesByStudio: loader<number, GameRow[]>((ids) => groupBy<GameRow>(db, 'SELECT * FROM games WHERE studio_id IN ($IDS) ORDER BY release_year DESC', 'studio_id', ids), []),
    reviewsByGame: loader<number, ReviewRow[]>((ids) => groupBy<ReviewRow>(db, 'SELECT * FROM reviews WHERE game_id IN ($IDS) ORDER BY id DESC', 'game_id', ids), []),
    reviewsByAuthor: loader<number, ReviewRow[]>((ids) => groupBy<ReviewRow>(db, 'SELECT * FROM reviews WHERE author_id IN ($IDS) ORDER BY id DESC', 'author_id', ids), []),
    gameRating: loader<number, RatingRow | null>((ids) => ratings(db, 'game_id', ids), null),
    authorRating: loader<number, RatingRow | null>((ids) => ratings(db, 'author_id', ids), null),
  };
}

export const ratingOf = (r: RatingRow | null) => ({ count: r?.count ?? 0, avg: r?.avg == null ? null : Math.round(r.avg * 10) / 10 });

export type Loaders = ReturnType<typeof makeLoaders>;
