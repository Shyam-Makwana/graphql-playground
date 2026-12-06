import { useEffect, useRef, useState } from 'react';
import Code from './Code';
import { Icon } from './Icon';
import { snippet, SNIPPET_LABELS, type SnippetLang } from '../lib/snippets';

type Props = { open: boolean; onClose: () => void; query: string; variables: string; headers: string; onCopied: (msg: string) => void };

export default function SnippetDialog({ open, onClose, query, variables, headers, onCopied }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [lang, setLang] = useState<SnippetLang>('curl');
  const url = `${location.origin}/api/graphql`;
  const code = open ? snippet(lang, url, query, variables, headers) : '';

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      onCopied(`${SNIPPET_LABELS[lang]} code copied`);
    } catch {
      onCopied('Copy failed. Select the code and copy it by hand.');
    }
  };

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-labelledby="snip-title">
      <div className="dialog-in">
        <div className="dialog-head">
          <h2 id="snip-title">Use this query in your code</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="seg" role="tablist" aria-label="Language">
          {(Object.keys(SNIPPET_LABELS) as SnippetLang[]).map((l) => (
            <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)} autoFocus={lang === l}>{SNIPPET_LABELS[l]}</button>
          ))}
        </div>
        <div className="snip">{open && <Code key={lang} value={code} lang="plain" readOnly gutters={false} label={`${SNIPPET_LABELS[lang]} code`} />}</div>
        <div className="dialog-foot">
          <p className="muted">The API is public. No key needed.</p>
          <button type="button" className="btn" onClick={copy}><Icon name="copy" size={16} />Copy code</button>
        </div>
      </div>
    </dialog>
  );
}
