import type { Database } from '@ismou-workspace/server-kit';
import { appKeys } from './keys/app-key.entity.ts';
import { appSessions } from './session/app-session.entity.ts';
import { appSignInAttempts } from './session/app-sign-in-attempt.entity.ts';

/** Tables every app includes in its `src/database/schema.ts` (and therefore its migrations). */
export const platformTables = {
  appKeys,
  appSessions,
  appSignInAttempts,
};

/** Any app database whose schema includes `platformTables`; only the query builder is used. */
export type PlatformDatabase = Database<Record<string, unknown>>;
