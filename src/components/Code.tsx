import { useEffect, useRef } from 'react';
import { EditorState, type Extension } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, placeholder as ph } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { bracketMatching, foldGutter, indentOnInput, syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { lintGutter } from '@codemirror/lint';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import { json } from '@codemirror/lang-json';
import { tags as t } from '@lezer/highlight';
import { graphql, updateSchema } from 'cm6-graphql';
import type { GraphQLSchema } from 'graphql';

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.definitionKeyword, t.operatorKeyword], color: 'var(--syn-keyword)' },
  { tag: [t.propertyName, t.definition(t.variableName)], color: 'var(--syn-field)' },
  { tag: [t.typeName, t.className], color: 'var(--syn-type)' },
  { tag: [t.variableName, t.special(t.variableName)], color: 'var(--syn-var)' },
  { tag: [t.string, t.special(t.string)], color: 'var(--syn-string)' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--syn-number)' },
  { tag: [t.attributeName, t.meta], color: 'var(--syn-directive)' },
  { tag: t.comment, color: 'var(--muted)', fontStyle: 'italic' },
  { tag: [t.punctuation, t.bracket, t.separator], color: 'var(--syn-punct)' },
  { tag: t.invalid, color: 'var(--bad)' },
]);

const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '13.5px', backgroundColor: 'transparent', color: 'var(--ink)' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.6' },
  '.cm-content': { padding: '10px 0', caretColor: 'var(--ink)' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--faint)' },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 8px 0 12px', minWidth: '32px' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--active-line)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'var(--selection) !important' },
  '&.cm-focused': { outline: 'none' },
  '.cm-cursor': { borderLeftColor: 'var(--ink)' },
  '.cm-matchingBracket': { backgroundColor: 'var(--active-line)', outline: '1px solid var(--line-strong)' },
  '.cm-tooltip': { backgroundColor: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line-strong)', borderRadius: '8px', boxShadow: 'var(--shadow-pop)', overflow: 'hidden' },
  '.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--mono)', fontSize: '13px', maxHeight: '16em' },
  '.cm-tooltip-autocomplete > ul > li': { padding: '3px 10px !important' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--selection)', color: 'var(--ink)' },
  '.cm-completionDetail': { color: 'var(--muted)', fontStyle: 'normal', marginLeft: '1em' },
  '.cm-completionInfo': { padding: '8px 10px', fontFamily: 'var(--sans)', fontSize: '13px', maxWidth: '320px' },
  '.cm-diagnostic': { fontFamily: 'var(--sans)', fontSize: '13px', padding: '6px 10px' },
  '.cm-diagnostic-error': { borderLeft: '3px solid var(--bad)' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--bad)', textUnderlineOffset: '3px' },
  '.cm-placeholder': { color: 'var(--faint)' },
  '.cm-foldGutter span': { color: 'var(--faint)' },
  '.cm-panels': { backgroundColor: 'var(--surface-2)', color: 'var(--ink)' },
  '.cm-panels.cm-panels-top': { borderBottom: '1px solid var(--line)' },
});

type Props = {
  value: string;
  onChange?: (v: string) => void;
  lang: 'graphql' | 'json' | 'plain';
  readOnly?: boolean;
  schema?: GraphQLSchema | null;
  onRun?: () => void;
  onShowInDocs?: (type?: string, field?: string) => void;
  label: string;
  placeholder?: string;
  gutters?: boolean;
};

export default function Code({ value, onChange, lang, readOnly, schema, onRun, onShowInDocs, label, placeholder, gutters = true }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const cb = useRef({ onChange, onRun, onShowInDocs });
  cb.current = { onChange, onRun, onShowInDocs };

  useEffect(() => {
    const run = () => { cb.current.onRun?.(); return true; };
    const exts: Extension[] = [
      history(), drawSelection(), indentOnInput(), bracketMatching(), closeBrackets(), highlightSelectionMatches(),
      syntaxHighlighting(highlight), theme,
      keymap.of([{ key: 'Mod-Enter', run, preventDefault: true }, ...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
      EditorView.updateListener.of((u) => { if (u.docChanged) cb.current.onChange?.(u.state.doc.toString()); }),
      EditorView.contentAttributes.of({ 'aria-label': label }),
      EditorState.tabSize.of(2),
    ];
    if (gutters) exts.push(lineNumbers(), highlightActiveLineGutter(), foldGutter());
    if (!readOnly) exts.push(highlightActiveLine(), autocompletion({ icons: false }));
    if (readOnly) exts.push(EditorState.readOnly.of(true), EditorView.editable.of(true));
    if (placeholder) exts.push(ph(placeholder));
    if (lang === 'plain') exts.push(EditorView.lineWrapping);
    if (lang === 'json') exts.push(json());
    else if (lang === 'graphql') exts.push(lintGutter(), graphql(schema ?? undefined, { onShowInDocs: (field, type, parent) => cb.current.onShowInDocs?.(parent ?? type, parent ? field : undefined) }));

    view.current = new EditorView({ parent: host.current!, state: EditorState.create({ doc: value, extensions: exts }) });
    return () => view.current?.destroy();
    // The editor is created once; value and schema updates are pushed in below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  useEffect(() => {
    if (view.current && lang === 'graphql' && schema) updateSchema(view.current, schema);
  }, [schema, lang]);

  return <div className="code" ref={host} />;
}
