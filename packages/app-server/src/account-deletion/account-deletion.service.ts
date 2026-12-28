import type { Logger } from '@ismou-workspace/server-kit';
import type { AppSessionRepository } from '../session/app-session.repository.ts';

/** What an app drops of its own when an account is deleted (its entities, their files...). */
export type AccountDeletionHandler = (accountId: string) => void | Promise<void>;

export interface AccountDeletionServiceOptions {
  sessions: Pick<AppSessionRepository, 'deleteByAccount'>;
  /** The app's own clean-up, after the platform's. */
  onAccountDeleted?: AccountDeletionHandler;
  logger: Logger;
}

/**
 * Forgets a deleted account: signs it out of the app, then lets the app drop what it owned (the
 * core drops the shares). Safe to repeat: the core may announce the same account twice.
 */
export function createAccountDeletionService({
  sessions,
  onAccountDeleted,
  logger,
}: AccountDeletionServiceOptions) {
  return {
    async forget(accountId: string): Promise<void> {
      sessions.deleteByAccount(accountId);
      try {
        await onAccountDeleted?.(accountId);
      } catch (error) {
        logger.error({ err: error, accountId }, 'Could not drop the data of a deleted account');
        throw error;
      }
    },
  };
}

export type AccountDeletionService = ReturnType<typeof createAccountDeletionService>;
