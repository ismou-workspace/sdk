import { AppOriginsSchema, CORE_API_PATHS } from '@ismou-workspace/contracts';
import type { Logger } from '@ismou-workspace/server-kit';
import type { CoreApiClient } from '../core-api/core-api.client.ts';

/** How long the origins read from the core are used before they are read again. */
export const APP_ORIGINS_TTL_MS = 60 * 1000;

export interface AppOriginsClientOptions {
  coreApi: Pick<CoreApiClient, 'asApp'>;
  logger: Logger;
  /** The clock, for tests. */
  now?: () => number;
}

/**
 * The origins of the core and of every enrolled app, read from the core as the app itself
 * (`CORE_API_PATHS.appOrigins`): the pages that may frame the app's embeddable pages
 * (`frame-ancestors`). Read at most once a minute; while the core can't tell (unreachable, the
 * app not enrolled), the last origins read, or none: the page then frames on its own origin only.
 */
export function createAppOriginsClient({
  coreApi,
  logger,
  now = Date.now,
}: AppOriginsClientOptions) {
  let known: readonly string[] = [];
  let readAt: number | undefined;
  let pending: Promise<readonly string[]> | undefined;

  async function read(): Promise<readonly string[]> {
    try {
      const response = await coreApi.asApp(CORE_API_PATHS.appOrigins);
      if (!response.ok) throw new Error(`The core answered ${response.status}.`);
      known = AppOriginsSchema.parse(await response.json()).origins;
    } catch (error) {
      logger.warn({ err: error }, 'The origins of the apps could not be read');
    }
    readAt = now();
    return known;
  }

  return {
    /** The origins that may frame the app's embeddable pages. Never throws. */
    frameAncestors(): Promise<readonly string[]> {
      if (readAt !== undefined && now() - readAt < APP_ORIGINS_TTL_MS) {
        return Promise.resolve(known);
      }
      pending ??= read().finally(() => {
        pending = undefined;
      });
      return pending;
    },
  };
}

export type AppOriginsClient = ReturnType<typeof createAppOriginsClient>;
