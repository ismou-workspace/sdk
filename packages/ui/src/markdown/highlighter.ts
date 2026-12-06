import { bundledLanguages, codeToHtml } from 'shiki';

/** The theme of every highlighted block: GitHub's light colours, quiet on a muted surface. */
const THEME = 'github-light-default';

/**
 * The code as coloured spans (lines joined by `<br>`, without the `<pre>` around them), or
 * `undefined` for a language the highlighter has no grammar for. Loaded on demand: the
 * highlighter and each grammar are fetched the first time a block needs them.
 */
export async function highlightCode(code: string, language: string): Promise<string | undefined> {
  const lang = language.toLowerCase();
  if (!(lang in bundledLanguages)) return undefined;
  return codeToHtml(code, { lang, theme: THEME, structure: 'inline' });
}
