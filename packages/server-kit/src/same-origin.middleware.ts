import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Refuses a request that changes something unless this very origin sent it. The apps and the core
 * are one site (subdomains, or ports, of one host): a browser attaches the cookies of one to what
 * a page of another sends, whatever its content type, so only the exact `Origin` tells them apart.
 */
export function requireOwnOrigin(origin: string) {
  return createMiddleware(async (context, next) => {
    if (!SAFE_METHODS.has(context.req.method)) {
      const sent = context.req.header('origin');
      // Without referrer, a form's post carries no origin: the browser still says where from.
      const unnamed = sent === undefined || sent === 'null';
      const own = unnamed
        ? context.req.header('sec-fetch-site') === 'same-origin'
        : sent === origin;
      if (!own) throw new HTTPException(403, { message: 'This request comes from elsewhere.' });
    }
    await next();
  });
}
