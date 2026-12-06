import { useState } from 'react';
import { LESSONS, type Example } from '../lib/examples';
import type { HistoryItem } from '../lib/store';
import { Icon } from './Icon';

type Props = {
  activeId: string | null;
  history: HistoryItem[];
  onExample: (e: Example) => void;
  onHistory: (h: HistoryItem) => void;
  onClearHistory: () => void;
  onClose: () => void;
};

const ago = (at: number) => {
  const s = Math.round((Date.now() - at) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const firstLine = (q: string) => q.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#')) ?? 'Untitled';

/** Renders `backticked` words in example notes as inline code. */
const rich = (s: string) => s.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

export default function Sidebar({ activeId, history, onExample, onHistory, onClearHistory, onClose }: Props) {
  const [tab, setTab] = useState<'examples' | 'history'>('examples');
  return (
    <nav className="side" aria-label="Examples and history">
      <div className="side-top">
      <div className="seg seg-full" role="tablist" aria-label="Sidebar">
        <button type="button" role="tab" aria-selected={tab === 'examples'} onClick={() => setTab('examples')}>Examples</button>
        <button type="button" role="tab" aria-selected={tab === 'history'} onClick={() => setTab('history')}>
          History{history.length > 0 && <span className="count">{history.length}</span>}
        </button>
      </div>
      <button type="button" className="icon-btn only-narrow" onClick={onClose} aria-label="Close examples"><Icon name="close" /></button>
      </div>
      <div className="side-body">
        {tab === 'examples' && LESSONS.map((l) => (
          <div key={l.title} className="lesson">
            <h3>{l.title}</h3>
            <ul>
              {l.examples.map((e) => (
                <li key={e.id}>
                  <button type="button" className={`ex${activeId === e.id ? ' is-active' : ''}`} onClick={() => onExample(e)} aria-current={activeId === e.id ? 'true' : undefined}>
                    <span className="ex-title">{e.title}</span>
                    <span className="ex-note">{rich(e.note)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {tab === 'history' && (
          history.length === 0 ? (
            <div className="side-empty">
              <Icon name="clock" size={22} />
              <p>Queries you run are saved here, on this device only.</p>
            </div>
          ) : (
            <>
              <ul className="hist">
                {history.map((h) => (
                  <li key={h.at}>
                    <button type="button" onClick={() => onHistory(h)}>
                      <span className="hist-top">
                        <span className={`kind k-${h.kind}`}>{h.kind}</span>
                        <span className="hist-name">{h.name ?? firstLine(h.query)}</span>
                      </span>
                      <span className="hist-meta">{ago(h.at)}{h.status >= 400 && <span className="bad-text">, failed ({h.status})</span>}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="ghost sm clear" onClick={onClearHistory}><Icon name="trash" size={16} />Clear history</button>
            </>
          )
        )}
      </div>
    </nav>
  );
}
