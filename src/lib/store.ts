export type Draft = { query: string; variables: string; headers: string };
export type HistoryItem = Draft & { at: number; name: string | null; kind: string; status: number };

const HISTORY_KEY = 'gqlp-history';
const DRAFT_KEY = 'gqlp-draft';
const MAX_HISTORY = 30;

const read = <T>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
};

export const loadHistory = () => read<HistoryItem[]>(HISTORY_KEY, []);
export const loadDraft = () => read<Draft | null>(DRAFT_KEY, null);
export const saveDraft = (d: Draft) => write(DRAFT_KEY, d);
export const clearHistory = () => write(HISTORY_KEY, []);

/** Adds a run to the top of history, replacing an identical earlier run. */
export function pushHistory(item: HistoryItem) {
  const same = (h: HistoryItem) => h.query === item.query && h.variables === item.variables && h.headers === item.headers;
  const next = [item, ...loadHistory().filter((h) => !same(h))].slice(0, MAX_HISTORY);
  write(HISTORY_KEY, next);
  return next;
}

const toB64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64Url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Packs a draft into a compact, URL safe string for the share link. */
export async function encodeShare(d: Draft) {
  const raw = new TextEncoder().encode(JSON.stringify({ q: d.query, v: d.variables || undefined, h: d.headers || undefined }));
  return toB64Url(await pipe(raw, new CompressionStream('deflate-raw')));
}

export async function decodeShare(s: string): Promise<Draft | null> {
  try {
    const raw = await pipe(fromB64Url(s), new DecompressionStream('deflate-raw'));
    const o = JSON.parse(new TextDecoder().decode(raw));
    if (typeof o.q !== 'string') return null;
    return { query: o.q, variables: typeof o.v === 'string' ? o.v : '', headers: typeof o.h === 'string' ? o.h : '' };
  } catch {
    return null;
  }
}
