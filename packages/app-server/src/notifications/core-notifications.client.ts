import { CORE_API_PATHS, type NotificationInput } from '@ismou-workspace/contracts';
import type { Logger } from '@ismou-workspace/server-kit';
import type { CoreApiClient } from '../core-api/core-api.client.ts';

export interface CoreNotificationsClientOptions {
  coreApi: Pick<CoreApiClient, 'asApp'>;
  logger: Logger;
}

/** Notifications the app has the core send, server to server, with the app's own token. */
export function createCoreNotificationsClient({ coreApi, logger }: CoreNotificationsClientOptions) {
  return {
    /**
     * Never throws. `gone`: the account no longer exists, left the app, or can't read `entity`.
     * `failed`: worth another try.
     */
    async send(input: NotificationInput): Promise<'sent' | 'gone' | 'failed'> {
      try {
        const response = await coreApi.asApp(CORE_API_PATHS.notifications, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (response.ok) return 'sent';
        if (response.status === 404) return 'gone';
        logger.error({ status: response.status }, 'The core refused a notification');
      } catch (error) {
        logger.error({ err: error }, 'Notification not sent: the core is unreachable');
      }
      return 'failed';
    },

    /** Takes back what a tag names (an email read elsewhere). Never throws. */
    async clear(accountId: string, tag: string): Promise<void> {
      const query = new URLSearchParams({ account: accountId, tag });
      try {
        const response = await coreApi.asApp(`${CORE_API_PATHS.notifications}?${query}`, {
          method: 'DELETE',
        });
        if (!response.ok) {
          logger.warn({ status: response.status }, 'The core refused to take a notification back');
        }
      } catch (error) {
        logger.warn({ err: error }, 'Notification not taken back: the core is unreachable');
      }
    },
  };
}

export type CoreNotificationsClient = ReturnType<typeof createCoreNotificationsClient>;
