import {
  type Account,
  DEFAULT_PREFERENCES,
  type DelegablePermission,
} from '@ismou-workspace/contracts';
import { randomToken, sha256 } from '@ismou-workspace/server-kit';
import type { PlatformConfig } from '../platform.config.ts';
import type { PlatformDatabase } from '../platform.tables.ts';
import { createAppCookies } from '../session/app.cookies.ts';
import { createAppSessionRepository } from '../session/app-session.repository.ts';

const TEST_SESSION_TTL_MS = 60 * 60 * 1000;

export interface TestAppSessionOptions {
  database: PlatformDatabase;
  /** The config given to `createPlatform`: the cookie name derives from it. */
  config: PlatformConfig;
  account: Account;
  /** Permissions granted to the app for this account. */
  permissions: DelegablePermission[];
  /** Defaults to one hour from now. */
  expiresAt?: Date;
  /** Defaults to one hour from now; an earlier date makes the next request refresh the grant. */
  accessTokenExpiresAt?: Date;
  /** The core session it belongs to (back-channel logout). */
  sid?: string;
  /** The account administers the platform's apps (the app's settings). Defaults to `false`. */
  administrator?: boolean;
}

/** Stores an app session as a sign-in would; returns its token. */
function storeTestSession({
  database,
  account,
  permissions,
  expiresAt = new Date(Date.now() + TEST_SESSION_TTL_MS),
  accessTokenExpiresAt = new Date(Date.now() + TEST_SESSION_TTL_MS),
  sid = 'test-sid',
  administrator = false,
}: TestAppSessionOptions): string {
  const token = randomToken();
  createAppSessionRepository(database).create({
    tokenHash: sha256(token),
    account,
    preferences: DEFAULT_PREFERENCES,
    administrator,
    permissions,
    idToken: 'test-id-token',
    sid,
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    accessTokenExpiresAt,
    expiresAt,
  });
  return token;
}

/**
 * Stores an app session as the OIDC callback would, and returns the `cookie` request header
 * that carries it.
 */
export function createTestAppSession(options: TestAppSessionOptions): string {
  return `${createAppCookies({ config: options.config }).session.name}=${storeTestSession(options)}`;
}

/**
 * Stores an app session as a native client opens one (`APP_PROTOCOL_PATHS.nativeSessions`), and
 * returns the `authorization` request header that carries it.
 */
export function createTestNativeSession(options: TestAppSessionOptions): string {
  return `Bearer ${storeTestSession(options)}`;
}
