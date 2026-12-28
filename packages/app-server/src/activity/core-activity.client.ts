import { type ActivityReport, CORE_ACTIVITY_PATHS } from '@ismou-workspace/contracts';
import type { Logger } from '@ismou-workspace/server-kit';
import type { CoreApiClient } from '../core-api/core-api.client.ts';

export interface CoreActivityClientOptions {
  coreApi: Pick<CoreApiClient, 'asApp'>;
  logger: Logger;
}

/**
 * Reports the app's own events to the core's activity log, server to server, with the app's
 * own token. Actions must be in the app's namespaces (those of its permissions, e.g.
 * `contacts:contact-created`): the core refuses the others.
 */
export function createCoreActivityClient({ coreApi, logger }: CoreActivityClientOptions) {
  async function send(report: ActivityReport): Promise<void> {
    try {
      const response = await coreApi.asApp(CORE_ACTIVITY_PATHS.reports, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(report),
      });
      if (!response.ok) {
        logger.error(
          { action: report.action, status: response.status },
          'The core refused an activity report',
        );
      }
    } catch (error) {
      logger.error(
        { err: error, action: report.action },
        'Activity not reported: the core is unreachable or the app not enrolled',
      );
    }
  }

  return {
    /**
     * Fire and forget: never throws and never needs awaiting, so reporting can't break or slow
     * the request. Failures are logged. The returned promise settles once the core answered.
     */
    record(report: ActivityReport): Promise<void> {
      return send(report);
    },
  };
}

export type CoreActivityClient = ReturnType<typeof createCoreActivityClient>;
