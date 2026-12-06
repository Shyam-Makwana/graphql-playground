import { GraphQLError, Kind, type ASTNode, type ValidationContext, type ASTVisitor, type FragmentDefinitionNode, type SelectionSetNode } from 'graphql';

export const MAX_DEPTH = 8;
export const MAX_RAW_DEPTH = 15;
export const MAX_ALIASES = 20;
export const MAX_LIST = 50;
export const MAX_BODY_BYTES = 80_000;
export const CAPS = { reviews: 400, games: 60, authors: 40 } as const;

export const clampLimit = (n: number | null | undefined, fallback = 20) => Math.max(0, Math.min(MAX_LIST, n ?? fallback));

const fail = (message: string, code: string, node?: ASTNode) => new GraphQLError(message, { nodes: node ? [node] : undefined, extensions: { code } });

/** Rejects documents that nest deeper than MAX_DEPTH or use more than MAX_ALIASES aliases. */
export function costRule(context: ValidationContext): ASTVisitor {
  const fragments = new Map<string, FragmentDefinitionNode>();
  for (const def of context.getDocument().definitions) if (def.kind === Kind.FRAGMENT_DEFINITION) fragments.set(def.name.value, def);

  // Introspection nests type references deeply, so it only counts toward the looser MAX_RAW_DEPTH.
  const depthOf = (set: SelectionSetNode | undefined, seen: Set<string>, raw: boolean): number => {
    if (!set) return 0;
    let max = 0;
    for (const sel of set.selections) {
      if (sel.kind === Kind.FIELD) {
        if (raw || !sel.name.value.startsWith('__')) max = Math.max(max, sel.selectionSet ? 1 + depthOf(sel.selectionSet, seen, raw) : 1);
      } else if (sel.kind === Kind.INLINE_FRAGMENT) max = Math.max(max, depthOf(sel.selectionSet, seen, raw));
      else {
        const name = sel.name.value;
        if (seen.has(name)) continue;
        max = Math.max(max, depthOf(fragments.get(name)?.selectionSet, new Set(seen).add(name), raw));
      }
    }
    return max;
  };

  let aliases = 0;
  return {
    Field(node) {
      if (node.alias && ++aliases === MAX_ALIASES + 1) context.reportError(fail(`Too many aliases. The limit is ${MAX_ALIASES}.`, 'QUERY_TOO_COMPLEX', node));
    },
    OperationDefinition(node) {
      const depth = depthOf(node.selectionSet, new Set(), false);
      const raw = depthOf(node.selectionSet, new Set(), true);
      if (depth > MAX_DEPTH) context.reportError(fail(`Query is nested ${depth} levels deep. The limit is ${MAX_DEPTH}.`, 'QUERY_TOO_COMPLEX', node));
      else if (raw > MAX_RAW_DEPTH) context.reportError(fail(`Introspection is nested ${raw} levels deep. The limit is ${MAX_RAW_DEPTH}.`, 'QUERY_TOO_COMPLEX', node));
    },
  };
}

/** Next 00:00 UTC, when the cron restores the sample data. */
export function nextReset(now = Date.now()) {
  const d = new Date(now);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)).toISOString();
}
