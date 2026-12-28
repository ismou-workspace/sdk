import { bundledLanguages, codeToHtml, type ThemeRegistrationRaw } from 'shiki';
import { TOKENS } from '../brand/tints.ts';

/** Three inks only: the language's words, the text, the remarks. */
const THEME: ThemeRegistrationRaw = {
  name: 'ismou',
  type: 'light',
  colors: { 'editor.foreground': TOKENS.colors.ink, 'editor.background': TOKENS.colors.white },
  settings: [
    { settings: { foreground: TOKENS.colors.ink } },
    {
      scope: ['keyword', 'storage', 'entity.name.tag', 'constant.language'],
      settings: { foreground: '#4a12c4' },
    },
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { foreground: TOKENS.colors.grey },
    },
  ],
};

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
