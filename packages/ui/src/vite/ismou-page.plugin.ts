/// <reference types="node" />
import type { HtmlTagDescriptor, Plugin } from 'vite';
import { APP_TINTS, type AppIconId, appFaviconSvg } from '../brand/app-icons.ts';
import { TINTS, TOKENS } from '../brand/tints.ts';

const FONT = 'host-grotesk-latin-wght-normal';

/** A short content hash (FNV-1a), so a redrawn icon gets a new address. */
function contentHash(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * What every page of an app says before its code runs: its icon, its tint on `<html>`, the
 * viewport, the browser's colour and, once built, the font's preload. `index.html` holds none of
 * them. In `vite.config.ts`: `plugins: [react(), tailwindcss(), ismouPage('mail')]`.
 */
export function ismouPage(id: AppIconId): Plugin {
  const tint = APP_TINTS[id];
  const theme = tint === 'none' ? TOKENS.colors.mistDeep : TINTS[tint].soft;
  const icon = appFaviconSvg(id);
  let base = '/';
  let fileName = '';

  return {
    name: 'ismou-page',
    configResolved(config) {
      base = config.base;
      const name = `icon-${id}-${contentHash(icon)}.svg`;
      fileName = config.build.assetsDir ? `${config.build.assetsDir}/${name}` : name;
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== `/${fileName}`) return next();
        response.setHeader('Content-Type', 'image/svg+xml');
        response.end(icon);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source: icon });
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        const tags: HtmlTagDescriptor[] = [
          {
            tag: 'link',
            attrs: { rel: 'icon', type: 'image/svg+xml', href: `${base}${fileName}` },
          },
          {
            tag: 'meta',
            attrs: {
              name: 'viewport',
              content:
                'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content',
            },
          },
          { tag: 'meta', attrs: { name: 'theme-color', content: theme } },
        ];
        const font = Object.keys(context.bundle ?? {}).find((file) => file.includes(FONT));
        if (font) {
          tags.push({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              crossorigin: true,
              href: `${base}${font}`,
            },
          });
        }
        return {
          html: html.replace(/<html\b/, `<html data-tint="${tint}"`),
          tags: tags.map((tag) => ({ ...tag, injectTo: 'head' })),
        };
      },
    },
  };
}
