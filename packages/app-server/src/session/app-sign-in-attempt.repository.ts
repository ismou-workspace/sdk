import { eq, lte } from 'drizzle-orm';
import type { PlatformDatabase } from '../platform.tables.ts';
import { appSignInAttempts } from './app-sign-in-attempt.entity.ts';

export interface AppSignInAttempt {
  state: string;
  codeVerifier: string;
  returnPath: string;
  expiresAt: Date;
}

export function createAppSignInAttemptRepository(database: PlatformDatabase) {
  return {
    create(attempt: AppSignInAttempt): void {
      database.insert(appSignInAttempts).values(attempt).run();
    },

    /** Deletes and returns the attempt: an attempt is usable once. */
    consume(state: string): AppSignInAttempt | undefined {
      const row = database
        .delete(appSignInAttempts)
        .where(eq(appSignInAttempts.state, state))
        .returning()
        .get();
      return (
        row && {
          state: row.state,
          codeVerifier: row.codeVerifier,
          returnPath: row.returnPath,
          expiresAt: row.expiresAt,
        }
      );
    },

    deleteExpired(now: Date): void {
      database.delete(appSignInAttempts).where(lte(appSignInAttempts.expiresAt, now)).run();
    },

    deleteAll(): void {
      database.delete(appSignInAttempts).run();
    },
  };
}

export type AppSignInAttemptRepository = ReturnType<typeof createAppSignInAttemptRepository>;
