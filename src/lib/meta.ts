export type Meta = {
  games: number;
  studios: number;
  authors: number;
  reviews: number;
  today: { queries: number; mutations: number };
  nextResetAt: string;
};

export async function fetchMeta(): Promise<Meta | null> {
  try {
    const res = await fetch('/api/meta');
    return res.ok ? ((await res.json()) as Meta) : null;
  } catch {
    return null;
  }
}

export function untilReset(iso: string, now = Date.now()) {
  const mins = Math.max(0, Math.round((new Date(iso).getTime() - now) / 60_000));
  const h = Math.floor(mins / 60);
  return h ? `${h} h ${mins % 60} min` : `${mins} min`;
}
