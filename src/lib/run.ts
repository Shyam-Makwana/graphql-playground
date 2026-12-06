import { Kind, parse, type DocumentNode, type SelectionSetNode, type FragmentDefinitionNode, getOperationAST } from 'graphql';

export const ENDPOINT = '/api/graphql';

export type RunResult = {
  status: number;
  ms: number;
  bytes: number;
  body: string;
  json: unknown;
  at: number;
};

export function parseJsonObject(text: string, label: string): Record<string, unknown> {
  if (!text.trim()) return {};
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    throw new Error(`${label} is not valid JSON. Check for a missing quote or comma.`);
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(`${label} must be a JSON object, like {"id": "1"}.`);
  return v as Record<string, unknown>;
}

export async function runQuery(query: string, variablesText: string, headersText: string, signal?: AbortSignal): Promise<RunResult> {
  const variables = parseJsonObject(variablesText, 'Variables');
  const extra = parseJsonObject(headersText, 'Headers');
  const headers = new Headers({ 'content-type': 'application/json', accept: 'application/graphql-response+json, application/json' });
  for (const [k, v] of Object.entries(extra)) {
    try {
      headers.set(k, String(v));
    } catch {
      throw new Error(`Header "${k}" is not a valid header name or value.`);
    }
  }
  const t0 = performance.now();
  const res = await fetch(ENDPOINT, { method: 'POST', headers, body: JSON.stringify({ query, variables }), signal });
  const body = await res.text();
  const ms = Math.round(performance.now() - t0);
  let json: unknown = null;
  try { json = JSON.parse(body); } catch { /* shown as raw text */ }
  return { status: res.status, ms, bytes: new TextEncoder().encode(body).length, body, json, at: Date.now() };
}

export type Shape = { name: string | null; kind: 'query' | 'mutation' | 'subscription'; depth: number; fields: number };

/** Operation name, type, nesting depth and field count, or null when the text does not parse. */
export function shapeOf(query: string): Shape | null {
  let doc: DocumentNode;
  try { doc = parse(query); } catch { return null; }
  const op = getOperationAST(doc);
  if (!op) return null;
  const frags = new Map<string, FragmentDefinitionNode>();
  for (const d of doc.definitions) if (d.kind === Kind.FRAGMENT_DEFINITION) frags.set(d.name.value, d);
  let fields = 0;
  const walk = (set: SelectionSetNode | undefined, seen: Set<string>): number => {
    if (!set) return 0;
    let max = 0;
    for (const s of set.selections) {
      if (s.kind === Kind.FIELD) { fields++; max = Math.max(max, 1 + walk(s.selectionSet, seen)); }
      else if (s.kind === Kind.INLINE_FRAGMENT) max = Math.max(max, walk(s.selectionSet, seen));
      else if (!seen.has(s.name.value)) max = Math.max(max, walk(frags.get(s.name.value)?.selectionSet, new Set(seen).add(s.name.value)));
    }
    return max;
  };
  const depth = walk(op.selectionSet, new Set());
  return { name: op.name?.value ?? null, kind: op.operation, depth, fields };
}

export const formatBytes = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);
