import type { Meta } from '../lib/meta';

type Props = { meta: Meta | null; onOpen: (type: string) => void };

const NODES = [
  { type: 'Studio', key: 'studios', label: 'studios' },
  { type: 'Game', key: 'games', label: 'games' },
  { type: 'Review', key: 'reviews', label: 'reviews' },
  { type: 'Author', key: 'authors', label: 'authors' },
] as const;
const EDGES = ['games', 'reviews', 'author'];

/** The four sample types as a chain, each a button that opens its docs. */
export default function SchemaMap({ meta, onOpen }: Props) {
  return (
    <figure className="map" aria-label="How the data connects">
      <ol className="map-row">
        {NODES.map((n, i) => (
          <li key={n.type} className="map-item">
            <button type="button" className={`node t-${n.type.toLowerCase()}`} onClick={() => onOpen(n.type)} aria-label={`${n.type} type docs`}>
              <span className="node-dot" aria-hidden="true" />
              <span className="node-name">{n.type}</span>
              <span className="node-count">{meta ? <>{meta[n.key]}<span className="unit"> {n.label}</span></> : ' '}</span>
            </button>
            {i < EDGES.length && (
              <span className="edge" aria-hidden="true">
                <span className="edge-label">{EDGES[i]}</span>
                <span className="edge-line" />
              </span>
            )}
          </li>
        ))}
      </ol>
      <figcaption>Each line is a field you can follow in one query. Click a type to read its docs.</figcaption>
    </figure>
  );
}
