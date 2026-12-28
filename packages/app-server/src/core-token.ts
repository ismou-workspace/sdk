import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { decodeProtectedHeader } from 'jose';
import type { z } from 'zod';
import type { OidcClient } from './oidc/oidc.client.ts';

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

/**
 * Reads the token the core signed for one of its calls, of the `typ` of that kind of call. Throws
 * a 401 without one the core signed for this app and still valid, and a 403 for one made for
 * something else: another kind of call, or claims that aren't this kind's.
 */
export function requireCoreToken<Claims extends z.ZodType>(
  oidcClient: Pick<OidcClient, 'verifyCoreToken'>,
  type: string,
  claims: Claims,
) {
  return async (context: Context): Promise<z.output<Claims>> => {
    const token = context.req.header('Authorization')?.match(BEARER_PATTERN)?.[1];
    if (!token) throw new HTTPException(401, { message: 'A core token is required.' });
    const payload = await oidcClient.verifyCoreToken(token);
    const parsed = claims.safeParse(payload);
    if (decodeProtectedHeader(token).typ !== type || !parsed.success) {
      throw new HTTPException(403, { message: 'This token does not allow this call.' });
    }
    return parsed.data;
  };
}
