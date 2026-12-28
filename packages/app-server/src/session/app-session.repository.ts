import type { Account, AccountPreferences, DelegablePermission } from '@ismou-workspace/contracts';
import { eq, lte } from 'drizzle-orm';
import type { PlatformDatabase } from '../platform.tables.ts';
import { appSessions } from './app-session.entity.ts';

/** What the core granted to the app for an account: identity, permissions and tokens. */
export interface SessionGrant {
  account: Account;
  preferences: AccountPreferences;
  /** The account administers the platform's apps (`APP_ADMINISTRATOR_CLAIM`): this one's settings. */
  administrator: boolean;
  permissions: DelegablePermission[];
  idToken: string;
  /** The core's OIDC session the grant belongs to. */
  sid: string;
  accessToken: string;
  refreshToken: string | null;
  accessTokenExpiresAt: Date;
}

export interface AppSession extends SessionGrant {
  /** sha256 of the opaque token held by the browser. */
  tokenHash: string;
  expiresAt: Date;
}

type AppSessionRow = typeof appSessions.$inferSelect;

function toAppSession(row: AppSessionRow): AppSession {
  return {
    tokenHash: row.tokenHash,
    account: {
      id: row.accountId,
      email: row.accountEmail,
      name: row.accountName,
      avatar: row.accountAvatar,
    },
    preferences: {
      locale: row.accountLocale,
      compactRows: row.compactRows,
      reducedMotion: row.reducedMotion,
      notifications: row.notificationLevel,
    },
    administrator: row.administrator,
    permissions: row.permissions,
    idToken: row.idToken,
    sid: row.sid,
    accessToken: row.accessToken,
    refreshToken: row.refreshToken,
    accessTokenExpiresAt: row.accessTokenExpiresAt,
    expiresAt: row.expiresAt,
  };
}

function toGrantColumns({ account, preferences, ...grant }: SessionGrant) {
  return {
    accountId: account.id,
    accountEmail: account.email,
    accountName: account.name,
    accountAvatar: account.avatar,
    accountLocale: preferences.locale,
    compactRows: preferences.compactRows,
    reducedMotion: preferences.reducedMotion,
    notificationLevel: preferences.notifications,
    administrator: grant.administrator,
    permissions: grant.permissions,
    idToken: grant.idToken,
    sid: grant.sid,
    accessToken: grant.accessToken,
    refreshToken: grant.refreshToken,
    accessTokenExpiresAt: grant.accessTokenExpiresAt,
  };
}

export function createAppSessionRepository(database: PlatformDatabase) {
  return {
    find(tokenHash: string): AppSession | undefined {
      const row = database
        .select()
        .from(appSessions)
        .where(eq(appSessions.tokenHash, tokenHash))
        .get();
      return row && toAppSession(row);
    },

    create(session: AppSession): void {
      database
        .insert(appSessions)
        .values({
          tokenHash: session.tokenHash,
          ...toGrantColumns(session),
          expiresAt: session.expiresAt,
          createdAt: new Date(),
        })
        .run();
    },

    /** Replaces the grant (tokens, permissions) of a session after a refresh. */
    update(tokenHash: string, grant: SessionGrant): AppSession | undefined {
      const row = database
        .update(appSessions)
        .set(toGrantColumns(grant))
        .where(eq(appSessions.tokenHash, tokenHash))
        .returning()
        .get();
      return row && toAppSession(row);
    },

    delete(tokenHash: string): void {
      database.delete(appSessions).where(eq(appSessions.tokenHash, tokenHash)).run();
    },

    deleteExpired(now: Date): void {
      database.delete(appSessions).where(lte(appSessions.expiresAt, now)).run();
    },

    /** Ends the app sessions of one core OIDC session (back-channel logout). */
    deleteBySid(sid: string): void {
      database.delete(appSessions).where(eq(appSessions.sid, sid)).run();
    },

    /**
     * Has the account's sessions renew their grant at their next request: their new ID tokens
     * carry the account as it is now (`SECURITY_EVENTS.accountUpdated`).
     */
    expireGrantsOf(accountId: string): void {
      database
        .update(appSessions)
        .set({ accessTokenExpiresAt: new Date(0) })
        .where(eq(appSessions.accountId, accountId))
        .run();
    },

    deleteByAccount(accountId: string): void {
      database.delete(appSessions).where(eq(appSessions.accountId, accountId)).run();
    },

    deleteAll(): void {
      database.delete(appSessions).run();
    },
  };
}

export type AppSessionRepository = ReturnType<typeof createAppSessionRepository>;
