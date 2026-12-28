import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

export interface HttpOnlyCookieOptions {
  /**
   * Server owning the cookie (`core`, or an app id). Browsers share cookies across ports,
   * so the name is always `ismou_<owner>_<purpose>`.
   */
  owner: string;
  purpose: string;
  /** Use `Secure` + the `__Host-` prefix. Required in production (https). */
  secure: boolean;
  ttlMs: number;
}

/** HttpOnly, SameSite=Lax, host-only cookie holding an opaque server-side token. */
export function createHttpOnlyCookie({ owner, purpose, secure, ttlMs }: HttpOnlyCookieOptions) {
  const baseName = `ismou_${owner}_${purpose}`;
  const name = secure ? `__Host-${baseName}` : baseName;
  const attributes = { path: '/', httpOnly: true, secure, sameSite: 'Lax' } as const;
  return {
    name,
    read: (context: Context): string | undefined => getCookie(context, name),
    write: (context: Context, value: string) =>
      setCookie(context, name, value, { ...attributes, maxAge: Math.floor(ttlMs / 1000) }),
    clear: (context: Context) => deleteCookie(context, name, attributes),
  };
}

export type HttpOnlyCookie = ReturnType<typeof createHttpOnlyCookie>;
