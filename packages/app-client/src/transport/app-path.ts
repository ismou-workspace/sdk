/**
 * The base path the app is served under (`/apps/drive`), `''` at the root of its origin. The
 * server names it in the `<base>` element of `index.html`; the Vite dev server serves at the root.
 */
export function appBasePath(): string {
  const href =
    typeof document === 'undefined' ? null : document.querySelector('base')?.getAttribute('href');
  return href ? href.replace(/\/+$/, '') : '';
}

/**
 * A path from the app's root (`/api/files`), on the page's origin: under the base path, if any.
 * A path already under it, or a URL, is returned as is: app paths never start with the base
 * path's segments (`/api`, `/.well-known`, `/assets`...).
 */
export function appPath(path: string): string {
  const base = appBasePath();
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  if (base && (path === base || path.startsWith(`${base}/`))) return path;
  return `${base}${path}`;
}
