import { Hono } from 'hono';
import { etag } from 'hono/etag';
import { HTTPException } from 'hono/http-exception';

/**
 * Icons change with a release, under the same address: browsers keep them but ask again before
 * each use (`no-cache`, answered `304` while their ETag holds), so a release shows its icons at
 * once, never a day later.
 */
export const SVG_IMAGE_CACHE_CONTROL = 'public, no-cache';

/** An SVG is an image: opened as a document, nothing in it may run or load. */
export const SVG_IMAGE_CONTENT_SECURITY_POLICY = "default-src 'none'; style-src 'unsafe-inline'";

export interface SvgImageRoutesOptions {
  /** The route's path, maybe with parameters (`/icons/:file`). */
  path: string;
  /** The image at the path's parameters, or `undefined` (a `404`). */
  find: (params: Record<string, string>) => string | undefined;
  /** The `404`'s message. */
  notFound?: string;
}

/** SVG images (an app's icon, its kinds' or services' icons), inert and revalidated on each use. */
export function createSvgImageRoutes({
  path,
  find,
  notFound = 'Not found.',
}: SvgImageRoutesOptions) {
  return new Hono().use(path, etag()).get(path, (context) => {
    const svg = find(context.req.param());
    if (svg === undefined) throw new HTTPException(404, { message: notFound });
    return context.body(svg, 200, {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': SVG_IMAGE_CACHE_CONTROL,
      'content-security-policy': SVG_IMAGE_CONTENT_SECURITY_POLICY,
    });
  });
}
