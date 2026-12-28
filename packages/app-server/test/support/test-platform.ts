import type { Account, AppManifestDeclaration } from '@ismou-workspace/contracts';
import { handleError, sha256 } from '@ismou-workspace/server-kit';
import { createTestDatabase } from '@ismou-workspace/test-kit';
import { Hono } from 'hono';
import type { PlatformConfig } from '../../src/platform.config.ts';
import { platformTables } from '../../src/platform.tables.ts';
import { createPlatform, type PlatformOptions } from '../../src/platform.ts';
import { createAppSessionRepository } from '../../src/session/app-session.repository.ts';
import {
  createTestAppSession,
  createTestCore,
  createTestNativeSession,
  type TestAppSessionOptions,
  type TestCoreOptions,
} from '../../src/testing/index.ts';
import { folderType, noteType } from './note-types.ts';

export const APP_URL = 'http://localhost:4100';
export const CORE_URL = 'http://localhost:4000';

export const testManifest: AppManifestDeclaration = {
  id: 'contacts',
  name: 'Contacts',
  permissions: ['account:read', 'notes.note:read', 'notes.note:write'],
  types: [folderType, noteType],
};

export const SESSION_COOKIE = 'ismou_contacts_session';

export const testAccount: Account = {
  id: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
  email: 'ada@example.com',
  name: 'Ada',
  avatar: { kind: 'generated', seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f' },
};

type SignInOverrides = Partial<
  Pick<
    TestAppSessionOptions,
    'account' | 'permissions' | 'expiresAt' | 'accessTokenExpiresAt' | 'sid' | 'administrator'
  >
>;

export interface TestPlatformOptions
  extends Pick<
      PlatformOptions,
      'onAccountDeleted' | 'providers' | 'handlers' | 'logger' | 'settings' | 'accountData'
    >,
    Pick<TestCoreOptions, 'enrolled' | 'routes' | 'refresh' | 'exchange'> {
  config?: Partial<PlatformConfig>;
}

/** The platform of a contacts app, with a test core (enrolled unless told otherwise). */
export async function createTestPlatform({
  config: overrides = {},
  onAccountDeleted,
  providers,
  handlers,
  logger,
  settings,
  accountData,
  ...coreOptions
}: TestPlatformOptions = {}) {
  const database = await createTestDatabase(platformTables);
  const core = createTestCore({ coreUrl: CORE_URL, appId: testManifest.id, ...coreOptions });
  const config: PlatformConfig = {
    appUrl: APP_URL,
    coreUrl: CORE_URL,
    manifest: testManifest,
    fetch: core.fetch,
    ...overrides,
  };
  const platform = createPlatform({
    database,
    config,
    onAccountDeleted,
    providers,
    handlers,
    logger,
    settings,
    accountData,
  });
  const app = new Hono().route('/', platform.routes).onError(handleError);

  return {
    app,
    database,
    platform,
    core,
    /** The session a cookie of `signIn` carries, as routes find it (`appSession`). */
    sessionOf: (cookie: string) => {
      const session = createAppSessionRepository(database).find(sha256(cookie.split('=')[1] ?? ''));
      if (!session) throw new Error('No such session.');
      return session;
    },
    /** Stores a valid session and returns the cookie header carrying its token. */
    signIn: (signInOverrides: SignInOverrides = {}) =>
      createTestAppSession({
        database,
        config,
        account: testAccount,
        permissions: ['account:read', 'notes.note:read'],
        ...signInOverrides,
      }),
    /** Stores a valid native client's session and returns the authorization header carrying it. */
    nativeSignIn: (signInOverrides: SignInOverrides = {}) =>
      createTestNativeSession({
        database,
        config,
        account: testAccount,
        permissions: ['account:read', 'notes.note:read'],
        ...signInOverrides,
      }),
  };
}
