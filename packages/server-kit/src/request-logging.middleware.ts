import type { MiddlewareHandler } from 'hono';
import { type RequestIdVariables, requestId } from 'hono/request-id';
import type { Logger } from './logger.ts';

interface RequestLoggingEnv {
  Variables: RequestIdVariables;
}

/**
 * One structured line per request: method, path (never the query string, which may carry
 * personal data), status, duration and a request id (echoed in `X-Request-Id`).
 * Headers, cookies and bodies are never logged.
 */
export function createRequestLogging(logger: Logger): MiddlewareHandler<RequestLoggingEnv>[] {
  const logRequest: MiddlewareHandler<RequestLoggingEnv> = async (context, next) => {
    const startedAt = performance.now();
    await next();
    const status = context.res.status;
    const entry = {
      reqId: context.get('requestId'),
      method: context.req.method,
      path: context.req.path,
      status,
      durationMs: Math.round((performance.now() - startedAt) * 10) / 10,
    };
    const message = `${entry.method} ${entry.path} ${status}`;
    if (status >= 500) logger.error(entry, message);
    else if (status >= 400) logger.warn(entry, message);
    else logger.info(entry, message);
  };
  return [requestId(), logRequest];
}
