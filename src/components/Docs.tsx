import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getNamedType, print, isEnumType, isInputObjectType, isInterfaceType, isObjectType, isScalarType, isUnionType,
  type GraphQLField, type GraphQLInputField, type GraphQLNamedType, type GraphQLSchema, type GraphQLType,
} from 'graphql';
import { Icon } from './Icon';

type Props = { schema: GraphQLSchema | null; error: string | null; target: { type: string; nonce: number } | null; onClose?: () => void; onRetry?: () => void };

const kindOf = (t: GraphQLNamedType) =>
  isObjectType(t) ? 'type' : isInputObjectType(t) ? 'input' : isEnumType(t) ? 'enum' : isUnionType(t) ? 'union' : isInterfaceType(t) ? 'interface' : 'scalar';

/** Colour key for the four types in the sample data; everything else stays neutral. */
export const tone = (name: string) => (['Game', 'Studio', 'Author', 'Review'].includes(name) ? `t-${name.toLowerCase()}` : '');

function TypeRef({ type, go }: { type: GraphQLType; go: (n: string) => void }) {
  const named = getNamedType(type);
  const s = type.toString();
  const i = s.indexOf(named.name);
  return (
    <span className="tref nowrap">
      {s.slice(0, i)}
      <button type="button" className={`tlink ${tone(named.name)}`} onClick={() => go(named.name)}>{named.name}</button>
      {s.slice(i + named.name.length)}
    </span>
  );
}

function Field({ f, go }: { f: GraphQLField<unknown, unknown> | GraphQLInputField; go: (n: string) => void }) {
  const args = 'args' in f ? f.args : [];
  const deprecated = 'deprecationReason' in f ? f.deprecationReason : null;
  return (
    <li className={`dfield${deprecated ? ' is-deprecated' : ''}`}>
      <div className="dsig">
        <span className="fname">{f.name}</span>
        {args.length > 0 && (
          <span className="dargs">
            (
            {args.map((a, i) => (
              <span key={a.name} className="darg">
                {a.name}: <TypeRef type={a.type} go={go} />
                {a.default && <span className="ddefault"> = {a.default.literal ? print(a.default.literal) : JSON.stringify(a.default.value)}</span>}
                {i < args.length - 1 && ', '}
              </span>
            ))}
            )
          </span>
        )}
        <span className="dcolon">: </span>
        <TypeRef type={f.type} go={go} />
      </div>
      {f.description && <p className="ddesc">{f.description}</p>}
      {deprecated && <p className="ddep">Deprecated. {deprecated}</p>}
    </li>
  );
}

export default function Docs({ schema, error, target, onClose, onRetry }: Props) {
  const [stack, setStack] = useState<string[]>([]);
  const [term, setTerm] = useState('');
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (target) setStack([target.type]);
  }, [target]);
  useEffect(() => { body.current?.scrollTo(0, 0); }, [stack]);

  const go = (name: string) => { setTerm(''); setStack((s) => [...s, name]); };
  const current = stack.length && schema ? schema.getType(stack[stack.length - 1]) ?? null : null;

  const groups = useMemo(() => {
    if (!schema) return [];
    const all = Object.values(schema.getTypeMap()).filter((t) => !t.name.startsWith('__'));
    const roots = [schema.getQueryType(), schema.getMutationType()].filter(Boolean).map((t) => t!.name);
    const rest = all.filter((t) => !roots.includes(t.name)).sort((a, b) => a.name.localeCompare(b.name));
    return [
      { title: 'Entry points', types: roots.map((n) => schema.getType(n)!) },
      { title: 'Object types', types: rest.filter((t) => isObjectType(t) || isUnionType(t)) },
      { title: 'Inputs and enums', types: rest.filter((t) => isInputObjectType(t) || isEnumType(t)) },
      { title: 'Scalars', types: rest.filter((t) => isScalarType(t)) },
    ];
  }, [schema]);

  const hits = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!schema || q.length < 2) return null;
    const out: { type: string; field?: string }[] = [];
    for (const t of Object.values(schema.getTypeMap())) {
      if (t.name.startsWith('__')) continue;
      if (t.name.toLowerCase().includes(q)) out.push({ type: t.name });
      if (isObjectType(t) || isInputObjectType(t)) for (const f of Object.values(t.getFields())) if (f.name.toLowerCase().includes(q)) out.push({ type: t.name, field: f.name });
    }
    return out.slice(0, 40);
  }, [term, schema]);

  return (
    <section className="docs" aria-label="Schema docs">
      <div className="docs-head">
        {stack.length > 0 ? (
          <button type="button" className="ghost sm" onClick={() => setStack((s) => s.slice(0, -1))}>
            <Icon name="back" />{stack.length > 1 ? stack[stack.length - 2] : 'All types'}
          </button>
        ) : <h2 className="docs-title">Schema</h2>}
        <span className="grow" />
        <a className="ghost sm" href="/api/schema.graphql" download="schema.graphql"><Icon name="download" />SDL</a>
        {onClose && <button type="button" className="icon-btn" onClick={onClose} aria-label="Close docs"><Icon name="close" /></button>}
      </div>
      <div className="docs-search">
        <Icon name="search" />
        <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search types and fields" aria-label="Search the schema" />
      </div>
      <div className="docs-body" ref={body}>
        {error && (
          <div className="docs-empty">
            <p>{error}</p>
            {onRetry && <button type="button" className="btn retry" onClick={onRetry}>Try again</button>}
          </div>
        )}
        {!schema && !error && <p className="docs-empty">Loading the schema…</p>}
        {hits && (
          hits.length ? (
            <ul className="dhits">
              {hits.map((h) => (
                <li key={h.type + (h.field ?? '')}>
                  <button type="button" onClick={() => { setTerm(''); setStack([h.type]); }}>
                    <span className={tone(h.type)}>{h.type}</span>{h.field && <span className="fname">.{h.field}</span>}
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="docs-empty">Nothing matches “{term}”.</p>
        )}
        {!hits && schema && !current && groups.map((g) => g.types.length > 0 && (
          <div key={g.title} className="dgroup">
            <h3>{g.title}</h3>
            <ul className="dtypes">
              {g.types.map((t) => (
                <li key={t.name}>
                  <button type="button" onClick={() => go(t.name)}>
                    <span className={`tname ${tone(t.name)}`}>{t.name}</span>
                    <span className="tdesc">{t.description?.split('\n')[0] ?? kindOf(t)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!hits && current && (
          <article className="dtype">
            <h2 className={tone(current.name)}>{current.name}</h2>
            <p className="dkind">{kindOf(current)}</p>
            {current.description && <p className="ddesc lead">{current.description}</p>}
            {(isObjectType(current) || isInputObjectType(current) || isInterfaceType(current)) && (
              <>
                <h3>Fields</h3>
                <ul className="dfields">{Object.values(current.getFields()).map((f) => <Field key={f.name} f={f} go={go} />)}</ul>
              </>
            )}
            {isEnumType(current) && (
              <>
                <h3>Values</h3>
                <ul className="dfields">{current.getValues().map((v) => (
                  <li key={v.name} className="dfield"><span className="fname">{v.name}</span>{v.description && <p className="ddesc">{v.description}</p>}</li>
                ))}</ul>
              </>
            )}
            {isUnionType(current) && (
              <>
                <h3>Can be one of</h3>
                <ul className="dfields">{current.getTypes().map((m) => (
                  <li key={m.name} className="dfield"><button type="button" className={`tlink ${tone(m.name)}`} onClick={() => go(m.name)}>{m.name}</button></li>
                ))}</ul>
              </>
            )}
          </article>
        )}
      </div>
    </section>
  );
}
