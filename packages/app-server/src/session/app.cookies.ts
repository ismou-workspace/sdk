import { createHttpOnlyCookie } from '@ismou-workspace/server-kit';
import type { PlatformConfig } from '../platform.config.ts';
import { APP_SESSION_TTL_MS, APP_SIGN_IN_ATTEMPT_TTL_MS } from './session.service.ts';

export interface AppCookiesOptions {
  config: PlatformConfig;
}

/**
 * The apps and the core are one site, and browsers share cookies across ports: each app's are
 * named after it, and take the `__Host-` prefix over https.
 */
export function createAppCookies({ config }: AppCookiesOptions) {
  const owner = config.manifest.id;
  const secure = new URL(config.appUrl).protocol === 'https:';
  return {
    /** Opaque session token; the database only stores its hash. */
    session: createHttpOnlyCookie({ owner, purpose: 'session', secure, ttlMs: APP_SESSION_TTL_MS }),
    /** Binds a pending sign-in attempt (its OAuth `state`) to the browser that started it. */
    signIn: createHttpOnlyCookie({
      owner,
      purpose: 'sign_in',
      secure,
      ttlMs: APP_SIGN_IN_ATTEMPT_TTL_MS,
    }),
  };
}

export type AppCookies = ReturnType<typeof createAppCookies>;
