import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildClientSchema, getIntrospectionQuery, parse, print, type GraphQLSchema, type IntrospectionQuery } from 'graphql';
import Code from './components/Code';
import Docs from './components/Docs';
import Result from './components/Result';
import SchemaMap from './components/SchemaMap';
import Sidebar from './components/Sidebar';
import SnippetDialog from './components/SnippetDialog';
import { Icon, Logo } from './components/Icon';
import { DEFAULT_EXAMPLE, type Example } from './lib/examples';
import { fetchMeta, untilReset, type Meta } from './lib/meta';
import { ENDPOINT, runQuery, shapeOf, type RunResult } from './lib/run';
import { clearHistory, decodeShare, encodeShare, loadDraft, loadHistory, pushHistory, saveDraft, type Draft, type HistoryItem } from './lib/store';

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('gqlp-theme', next); } catch { /* private mode */ }
    setTheme(next);
  };
  return { dark, toggle };
}

const initialDraft = (): Draft => loadDraft() ?? { query: DEFAULT_EXAMPLE.query, variables: DEFAULT_EXAMPLE.variables ?? '', headers: '' };

export default function App() {
  const { dark, toggle } = useTheme();
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [activeId, setActiveId] = useState<string | null>(() => (loadDraft() ? null : DEFAULT_EXAMPLE.id));
  const [schema, setSchema] = useState<GraphQLSchema | null>(null);
  const [schemaError, setSchemaError] = useState<string | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [docsOpen, setDocsOpen] = useState(false);
  const [docsTarget, setDocsTarget] = useState<{ type: string; nonce: number } | null>(null);
  const [sideOpen, setSideOpen] = useState(false);
  const [tab, setTab] = useState<'query' | 'result'>('query');
  const [extraTab, setExtraTab] = useState<'variables' | 'headers'>('variables');
  const [snipOpen, setSnipOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const shape = useMemo(() => shapeOf(draft.query), [draft.query]);

  const loadSchema = useCallback(async () => {
    setSchemaError(null);
    try {
      const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: getIntrospectionQuery() }) });
      const body = (await res.json()) as { data?: IntrospectionQuery };
      if (!body.data) throw new Error();
      setSchema(buildClientSchema(body.data));
    } catch {
      setSchemaError('The schema did not load, so autocomplete and docs are off for now. Queries still run.');
    }
  }, []);

  useEffect(() => {
    loadSchema();
    fetchMeta().then(setMeta);
    const m = /^#s=(.+)$/.exec(location.hash);
    if (m) decodeShare(m[1]).then((d) => {
      if (d) { setDraft(d); setActiveId(null); }
      else setToast('That share link is broken, so the last query was kept.');
      window.history.replaceState(null, '', location.pathname);
    });
  }, [loadSchema]);

  useEffect(() => { const t = setTimeout(() => saveDraft(draft), 400); return () => clearTimeout(t); }, [draft]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { document.body.classList.toggle('lock', sideOpen || docsOpen); }, [sideOpen, docsOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSideOpen(false); setDocsOpen(false); } };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const run = useCallback(async () => {
    const d = draftRef.current;
    if (!d.query.trim()) { setClientError('The editor is empty. Write a query or pick an example.'); setTab('result'); return; }
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setRunning(true);
    setClientError(null);
    setTab('result');
    try {
      const r = await runQuery(d.query, d.variables, d.headers, ctrl.signal);
      setResult(r);
      const s = shapeOf(d.query);
      setHistory(pushHistory({ ...d, at: r.at, name: s?.name ?? null, kind: s?.kind ?? 'query', status: r.status }));
      if (s?.kind === 'mutation') fetchMeta().then(setMeta);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setResult(null);
      setClientError(e instanceof TypeError ? 'Could not reach the API. Check your connection and run it again.' : (e as Error).message);
    } finally {
      if (abort.current === ctrl) setRunning(false);
    }
  }, []);

  const pickExample = (e: Example) => {
    setDraft({ query: e.query, variables: e.variables ?? '', headers: draftRef.current.headers });
    setActiveId(e.id);
    setExtraTab('variables');
    setSideOpen(false);
    setTab('query');
  };
  const pickHistory = (h: HistoryItem) => {
    setDraft({ query: h.query, variables: h.variables, headers: h.headers });
    setActiveId(null);
    setSideOpen(false);
    setTab('query');
  };
  const prettify = () => {
    try {
      setDraft((d) => ({ ...d, query: print(parse(d.query)) }));
    } catch {
      setToast('Fix the syntax error first, then prettify.');
    }
  };
  const share = async () => {
    const url = `${location.origin}/#s=${await encodeShare(draftRef.current)}`;
    try {
      await navigator.clipboard.writeText(url);
      setToast('Share link copied');
    } catch {
      prompt('Copy this link', url);
    }
  };
  const openDocs = (type?: string) => {
    if (type) setDocsTarget({ type, nonce: Date.now() });
    setDocsOpen(true);
  };
  const edit = (k: keyof Draft) => (v: string) => {
    setDraft((d) => ({ ...d, [k]: v }));
    if (k === 'query') setActiveId(null);
  };

  return (
    <div className={`app${docsOpen ? ' docs-open' : ''}`}>
      <a href="#editor" className="skip">Skip to the editor</a>
      <header className="top">
        <div className="top-in">
        <a className="brand" href="/" aria-label="GraphQL Playground home"><Logo /><span>GraphQL Playground</span></a>
        {meta && <p className="today">{meta.today.queries + meta.today.mutations} requests today</p>}
        <span className="grow" />
        <button type="button" className="ghost only-narrow hide-phone" onClick={() => setSideOpen(true)}><Icon name="menu" />Examples</button>
        <button type="button" className="ghost" onClick={() => (docsOpen ? setDocsOpen(false) : openDocs())} aria-pressed={docsOpen}><Icon name="book" /><span className="lbl">Docs</span></button>
        <button type="button" className="ghost" onClick={share}><Icon name="share" /><span className="lbl">Share</span></button>
        <button type="button" className="icon-btn" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}><Icon name={dark ? 'sun' : 'moon'} /></button>
        </div>
      </header>

      <main>
        <section className="intro">
          <div className="intro-text">
            <h1>Ask a game review database for exactly what you need.</h1>
            <p>
              A live GraphQL API with real queries and mutations. Pick an example, change it, and run it.
              {meta && <> Anything you add is wiped at 00:00 UTC, in {untilReset(meta.nextResetAt)}.</>}
            </p>
          </div>
          <SchemaMap meta={meta} onOpen={openDocs} />
        </section>

        <div className="mrow">
        <div className="mtabs seg seg-full" role="tablist" aria-label="Workspace">
          <button type="button" role="tab" aria-selected={tab === 'query'} onClick={() => setTab('query')}>Query</button>
          <button type="button" role="tab" aria-selected={tab === 'result'} onClick={() => setTab('result')}>Result{result && <span className={`dot ${result.status < 400 && !(result.json as { errors?: unknown })?.errors ? 'good' : 'bad'}`} />}</button>
        </div>
        <button type="button" className="ghost mex" onClick={() => setSideOpen(true)}><Icon name="menu" />Examples</button>
        </div>

        <div className={`work show-${tab}`}>
          <div className={`side-wrap${sideOpen ? ' is-open' : ''}`}>
            <div className="scrim" onClick={() => setSideOpen(false)} />
            <div className="side-sheet">
              <Sidebar activeId={activeId} history={history} onExample={pickExample} onHistory={pickHistory} onClearHistory={() => { clearHistory(); setHistory([]); }} onClose={() => setSideOpen(false)} />
            </div>
          </div>

          <section className="panel editor" id="editor" aria-label="Query editor">
            <div className="bar">
              <h2 className="bar-title">Query</h2>
              {shape && <p className="meta"><span className={`kind k-${shape.kind}`}>{shape.kind}</span><span>Depth {shape.depth}</span><span>{shape.fields} fields</span></p>}
              <span className="grow" />
              <button type="button" className="icon-btn" onClick={prettify} aria-label="Prettify query" title="Prettify"><Icon name="wand" /></button>
              <button type="button" className="icon-btn" onClick={() => setSnipOpen(true)} aria-label="Copy as code" title="Copy as curl, JavaScript or Python"><Icon name="code" /></button>
              <button type="button" className="btn run" onClick={run} disabled={running} title="Run (Ctrl or Cmd + Enter)"><Icon name="play" size={16} />Run</button>
            </div>
            <div className="panel-body"><Code value={draft.query} onChange={edit('query')} lang="graphql" schema={schema} onRun={run} onShowInDocs={(t) => openDocs(t)} label="GraphQL query" placeholder="Write a query, or pick an example" /></div>
            <div className="extras">
              <div className="extras-bar seg" role="tablist" aria-label="Request options">
                <button type="button" role="tab" aria-selected={extraTab === 'variables'} onClick={() => setExtraTab('variables')}>Variables</button>
                <button type="button" role="tab" aria-selected={extraTab === 'headers'} onClick={() => setExtraTab('headers')}>Headers</button>
              </div>
              <div className="extras-body">
                {extraTab === 'variables'
                  ? <Code key="v" value={draft.variables} onChange={edit('variables')} lang="json" onRun={run} label="Variables JSON" placeholder='Variables as JSON, for example { "id": "1" }' />
                  : <Code key="h" value={draft.headers} onChange={edit('headers')} lang="json" onRun={run} label="Headers JSON" placeholder='Extra request headers as JSON, for example { "X-Client": "playground" }' />}
              </div>
            </div>
          </section>

          <Result result={result} running={running} clientError={clientError} onPickExample={() => setSideOpen(true)} />

          <div className={`docs-wrap${docsOpen ? ' is-open' : ''}`}>
            <div className="scrim" onClick={() => setDocsOpen(false)} />
            <div className="docs-sheet"><Docs schema={schema} error={schemaError} target={docsTarget} onClose={() => setDocsOpen(false)} onRetry={loadSchema} /></div>
          </div>
        </div>
      </main>

      <footer className="foot">
        <div className="foot-in">
        <p>Started as a student project by <a href="https://shyammakwana.com">Shyam Makwana</a>.</p>
        <p className="foot-links">
          <a href="https://github.com/Shyam-Makwana/graphql-playground">Source on GitHub</a>
          <a href="/api/schema.graphql">Schema (SDL)</a>
        </p>
        </div>
      </footer>

      <SnippetDialog open={snipOpen} onClose={() => setSnipOpen(false)} query={draft.query} variables={draft.variables} headers={draft.headers} onCopied={setToast} />
      {toast && <div className="toast" role="status"><Icon name="check" size={16} />{toast}</div>}
    </div>
  );
}
