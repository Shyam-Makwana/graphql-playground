import { parseJsonObject } from './run';

export type SnippetLang = 'curl' | 'fetch' | 'python';
export const SNIPPET_LABELS: Record<SnippetLang, string> = { curl: 'curl', fetch: 'JavaScript', python: 'Python' };

/** Code that sends the current query from a terminal or another app. */
export function snippet(lang: SnippetLang, url: string, query: string, variablesText: string, headersText: string) {
  let variables: Record<string, unknown> = {};
  let headers: Record<string, unknown> = {};
  try { variables = parseJsonObject(variablesText, 'Variables'); } catch { /* keep empty */ }
  try { headers = parseJsonObject(headersText, 'Headers'); } catch { /* keep empty */ }
  const body = Object.keys(variables).length ? { query, variables } : { query };
  const allHeaders = { 'Content-Type': 'application/json', ...headers };

  if (lang === 'curl') {
    const h = Object.entries(allHeaders).map(([k, v]) => ` \\\n  -H ${shellQuote(`${k}: ${v}`)}`).join('');
    const oneLine = { ...body, query: query.replace(/#[^\n]*/g, '').replace(/\s+/g, ' ').trim() };
    return `curl ${url}${h} \\\n  --data ${shellQuote(JSON.stringify(oneLine))}`;
  }
  if (lang === 'fetch') {
    return `const res = await fetch(${JSON.stringify(url)}, {
  method: 'POST',
  headers: ${JSON.stringify(allHeaders, null, 2).replace(/\n/g, '\n  ')},
  body: JSON.stringify({
    query: \`${query.replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\n/g, '\n    ')}\`,${Object.keys(variables).length ? `\n    variables: ${JSON.stringify(variables, null, 2).replace(/\n/g, '\n    ')},` : ''}
  }),
});
const { data, errors } = await res.json();`;
  }
  return `import requests

query = """
${query.replace(/"""/g, '\\"\\"\\"')}
"""

res = requests.post(
    ${JSON.stringify(url)},
    json={"query": query${Object.keys(variables).length ? `, "variables": ${pyLiteral(variables)}` : ''}},
    headers=${pyLiteral(allHeaders)},
)
print(res.json())`;
}

const shellQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const pyLiteral = (v: unknown): string => JSON.stringify(v).replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False').replace(/\bnull\b/g, 'None');
