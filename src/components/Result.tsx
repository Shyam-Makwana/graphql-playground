import { useMemo, useState } from 'react';
import Code from './Code';
import { Icon } from './Icon';
import { formatBytes, type RunResult } from '../lib/run';

type GqlError = { message: string; extensions?: { code?: string } };
type Props = { result: RunResult | null; running: boolean; clientError: string | null; onPickExample: () => void };

type Row = Record<string, unknown>;

/** First list of objects in the data, with the path to it, for the table view. */
function findList(v: unknown, path: string[] = []): { path: string[]; rows: Row[] } | null {
  if (Array.isArray(v)) return v.length && v.every((x) => x && typeof x === 'object' && !Array.isArray(x)) ? { path, rows: v as Row[] } : null;
  if (v && typeof v === 'object') {
    for (const [k, child] of Object.entries(v)) {
      const hit = findList(child, [...path, k]);
      if (hit) return hit;
    }
  }
  return null;
}

const cell = (v: unknown): string => {
  if (v == null) return '–';
  if (Array.isArray(v)) return v.every((x) => typeof x !== 'object') ? v.join(', ') : `${v.length} item${v.length === 1 ? '' : 's'}`;
  if (typeof v === 'object') {
    const o = v as Row;
    return String(o.title ?? o.name ?? o.handle ?? o.field ?? JSON.stringify(o));
  }
  return String(v);
};

const STATUS_TEXT: Record<number, string> = { 200: 'OK', 400: 'Bad request', 413: 'Too large', 429: 'Rate limited', 500: 'Server error' };

export default function Result({ result, running, clientError, onPickExample }: Props) {
  const [view, setView] = useState<'json' | 'table'>('json');
  const json = result?.json as { data?: unknown; errors?: GqlError[] } | null;
  const errors = json?.errors ?? [];
  const pretty = useMemo(() => (result ? (result.json ? JSON.stringify(result.json, null, 2) : result.body) : ''), [result]);
  const list = useMemo(() => (json?.data ? findList(json.data) : null), [json]);
  const cols = useMemo(() => (list ? [...new Set(list.rows.flatMap((r) => Object.keys(r)))].slice(0, 8) : []), [list]);
  const ok = result && result.status < 400 && errors.length === 0;
  const shown = list ? view : 'json';

  return (
    <section className="panel result" aria-label="Result">
      <div className="bar">
        <h2 className="bar-title">Result</h2>
        {result && !running && (
          <p className="meta" aria-live="polite">
            <span className={`status ${ok ? 'good' : 'bad'}`}>{result.status} {result.status < 400 && errors.length ? 'with errors' : STATUS_TEXT[result.status] ?? ''}</span>
            <span>{result.ms} ms</span>
            <span className="opt">{formatBytes(result.bytes)}</span>
          </p>
        )}
        {running && <p className="meta" aria-live="polite"><span className="pulse">Running</span></p>}
        <span className="grow" />
        {result && (
          <div className="seg" role="group" aria-label="Result view">
            <button type="button" aria-pressed={shown === 'json'} onClick={() => setView('json')}><Icon name="braces" size={16} />JSON</button>
            <button type="button" aria-pressed={shown === 'table'} onClick={() => setView('table')} disabled={!list}><Icon name="table" size={16} />Table</button>
          </div>
        )}
      </div>

      {clientError && <div className="notice bad" role="alert">{clientError}</div>}
      {result && errors.length > 0 && (
        <ul className="errlist" role="alert">
          {errors.slice(0, 4).map((e, i) => (
            <li key={i}>{e.extensions?.code && <code className="errcode">{e.extensions.code}</code>}{e.message}</li>
          ))}
        </ul>
      )}

      <div className="panel-body">
        {!result && !clientError && (
          <div className="empty">
            <p className="empty-title">Run a query to see the response here.</p>
            <p>Press <kbd>Ctrl</kbd> <kbd>Enter</kbd> in the editor, or <button type="button" className="link" onClick={onPickExample}>pick an example</button>.</p>
          </div>
        )}
        {result && shown === 'json' && <Code value={pretty} lang="json" readOnly label="Response JSON" />}
        {result && shown === 'table' && list && (
          <div className="tablewrap">
            <p className="tablepath">{list.rows.length} row{list.rows.length === 1 ? '' : 's'} from <code>data.{list.path.join('.')}</code></p>
            <table className="rtable">
              <thead><tr>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                {list.rows.map((r, i) => (
                  <tr key={i}>{cols.map((c) => <td key={c} data-label={c} className={cell(r[c]).length > 28 ? 'long' : undefined}>{cell(r[c])}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
