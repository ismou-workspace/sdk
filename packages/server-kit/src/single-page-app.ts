import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import type { Env, Hono } from 'hono';

export interface SinglePageAppOptions {
  /** Directory holding the built web client (`index.html` + `assets/`). */
  root: string;
  /** Path prefixes owned by the server: never answered with `index.html`. */
  serverPrefixes: readonly string[];
  /**
   * Other HTML entries of the build, by the path each answers, everything under it included
   * (`{ '/embed': 'embed.html' }`): a page with a bundle of its own, routing only what it holds.
   */
  pages?: Readonly<Record<string, string>>;
}

const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';

/**
 * Serves a Vite build: fingerprinted assets are cached forever,
 * every other GET falls back to `index.html` for client-side routing.
 */
export function mountSinglePageApp<AppEnv extends Env>(
  app: Hono<AppEnv>,
  { root, serverPrefixes, pages = {} }: SinglePageAppOptions,
) {
  const indexPath = join(root, 'index.html');
  if (!existsSync(indexPath)) {
    console.warn(`Web client not found at ${indexPath}: only the API is served.`);
    return;
  }
  const htmlOf = (path: string) => readFileSync(path, 'utf8');
  const indexHtml = htmlOf(indexPath);
  const entries = Object.entries(pages).map(
    ([path, file]) => [path, htmlOf(join(root, file))] as const,
  );
  const isServerPath = (path: string) => serverPrefixes.some((prefix) => path.startsWith(prefix));

  // After the file is answered: `serveStatic`'s `onFound` comes too late to add a header.
  app.use(
    '/assets/*',
    async (context, next) => {
      await next();
      if (context.res.ok) context.res.headers.set('Cache-Control', IMMUTABLE_CACHE);
    },
    serveStatic({ root }),
  );
  const serveRootFile = serveStatic({ root });
  /** The HTML entry answering a path, when it isn't `index.html`'s. */
  const entryOf = (path: string) =>
    entries.find(([page]) => path === page || path.startsWith(`${page}/`))?.[1];
  // An HTML entry asked by its file (the root asks for `index.html`) is never served as a file,
  // which would be cached like one.
  const htmlFiles = new Set([
    '/',
    '/index.html',
    ...Object.values(pages).map((file) => `/${file}`),
  ]);
  app.get('*', async (context, next) => {
    if (isServerPath(context.req.path)) return next();
    const entry = entryOf(context.req.path);
    if (entry === undefined && !htmlFiles.has(context.req.path)) {
      const file = await serveRootFile(context, async () => {});
      if (file) return file;
    }
    context.header('Cache-Control', 'no-cache');
    return context.html(entry ?? indexHtml);
  });
}
