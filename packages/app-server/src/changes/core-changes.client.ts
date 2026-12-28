import {
  CHANGE_LIMITS,
  type ChangeReport,
  CORE_CHANGE_PATHS,
  type EntityPointer,
  type EntityTypeDefinition,
  type LiveTopic,
  type ReportedEntityChange,
} from '@ismou-workspace/contracts';
import type { Logger } from '@ismou-workspace/server-kit';
import type { CoreApiClient } from '../core-api/core-api.client.ts';
import type { ProviderCall, Providers } from '../providers/provider.routes.ts';

/** Changes reported within this delay go to the core together. */
const BATCH_DELAY_MS = 50;

/** A report the core finds too fast (`429`) is sent again, after the wait it asks, this often. */
const REPORT_RETRIES = 8;
/** The wait between retries, whatever the core asks: from a second to a minute. */
const RETRY_WAIT_MS = { least: 1000, most: 60_000 } as const;

/** One entity of a type the app provides changed (see `CoreChangesClient.entity`). */
export interface EntityChangeInput {
  type: string;
  ownerId: string;
  /** `null`: some entities of the type, too many to name, within `parentId`. */
  id: string | null;
  change: ReportedEntityChange;
  /**
   * Where it lies: its parent's id (of the type's parent type), or `null` at the top. Left out,
   * the provider's `read` says (a creation, an update). Give it for what can't be read anymore
   * (a deletion) and for `id: null`.
   */
  parentId?: string | null;
}

type ReportedChange = ChangeReport['changes'][number];

export interface CoreChangesClientOptions {
  appId: string;
  types: readonly EntityTypeDefinition[];
  providers: Providers;
  coreApi: Pick<CoreApiClient, 'asApp'>;
  logger: Logger;
}

/**
 * Reports what changed in the app to the core, which tells the pages that may read it (see
 * docs/architecture/live-updates.md). Writes through the core report themselves (the provider
 * routes); the app reports the rest: what its jobs, inbound paths and own routes change.
 */
export function createCoreChangesClient({
  appId,
  types,
  providers,
  coreApi,
  logger,
}: CoreChangesClientOptions) {
  const parentTypes = new Map(types.map((type) => [type.id, type.parent ?? null]));
  let pending: Promise<ReportedChange | undefined>[] = [];
  let flushing: Promise<void> | undefined;

  const ownerCall = (ownerId: string): ProviderCall => ({
    ownerId,
    actorId: ownerId,
    appId,
    within: undefined,
    place: undefined,
  });

  /**
   * The entities `entityId` lies within, nearest first, as its provider says. A step that can't
   * be read (gone, or failing) ends the chain there: who shares what lies above may not hear.
   */
  async function ancestorsOf(
    type: string,
    entityId: string,
    call: ProviderCall,
  ): Promise<EntityPointer[]> {
    const chain: EntityPointer[] = [];
    let current = { type, id: entityId };
    try {
      while (chain.length < CHANGE_LIMITS.ancestors) {
        const provider = providers[current.type];
        const parentType = parentTypes.get(current.type);
        if (!provider || !parentType) break;
        if (provider.ancestors) {
          chain.push(...(await provider.ancestors(call, current.id)));
          break;
        }
        const { parentId } = await provider.read(call, current.id);
        if (parentId === null) break;
        current = { type: parentType, id: parentId };
        chain.push(current);
      }
    } catch (error) {
      logger.debug({ err: error, type: current.type }, 'A change’s ancestors end unread');
    }
    return chain;
  }

  async function resolve(input: EntityChangeInput): Promise<ReportedChange | undefined> {
    const { type, ownerId, id, change, parentId } = input;
    if (!providers[type]) {
      logger.error({ type }, 'A change of a type the app does not provide was not reported');
      return undefined;
    }
    const call = ownerCall(ownerId);
    const parentType = parentTypes.get(type);
    let ancestors: EntityPointer[] = [];
    if (parentId && parentType) {
      ancestors = [
        { type: parentType, id: parentId },
        ...(await ancestorsOf(parentType, parentId, call)),
      ];
    } else if (parentId === undefined && id !== null) {
      ancestors = await ancestorsOf(type, id, call);
    }
    return {
      kind: 'entity',
      type,
      ownerId,
      id,
      change,
      ancestors: ancestors.slice(0, CHANGE_LIMITS.ancestors),
    };
  }

  /** Sends a report; one the core finds too fast (a folder of thousands deleted) waits and goes again. */
  async function send(changes: ReportedChange[]): Promise<void> {
    try {
      for (let attempt = 0; ; attempt += 1) {
        const response = await coreApi.asApp(CORE_CHANGE_PATHS.reports, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ changes } satisfies ChangeReport),
        });
        if (response.ok) return;
        if (response.status !== 429 || attempt === REPORT_RETRIES) {
          logger.warn({ status: response.status }, 'The core refused a change report');
          return;
        }
        const asked = Number(response.headers.get('retry-after')) * 1000;
        const wait = Math.min(
          RETRY_WAIT_MS.most,
          Math.max(RETRY_WAIT_MS.least, Number.isFinite(asked) ? asked : 0),
        );
        await new Promise((settle) => setTimeout(settle, wait));
      }
    } catch (error) {
      logger.warn({ err: error }, 'Changes not reported: the core is unreachable');
    }
  }

  async function flush(): Promise<void> {
    const batch = pending;
    pending = [];
    flushing = undefined;
    const unique = new Map<string, ReportedChange>();
    for (const change of await Promise.all(batch)) {
      if (change) unique.set(JSON.stringify(change), change);
    }
    const changes = [...unique.values()];
    for (let start = 0; start < changes.length; start += CHANGE_LIMITS.reportChanges) {
      await send(changes.slice(start, start + CHANGE_LIMITS.reportChanges));
    }
  }

  function enqueue(change: Promise<ReportedChange | undefined>): Promise<void> {
    pending.push(change);
    flushing ??= new Promise((settle) => setTimeout(settle, BATCH_DELAY_MS)).then(flush);
    return flushing;
  }

  return {
    /**
     * An entity of a type the app provides changed, right after the change is stored. Fire and
     * forget: never throws and never needs awaiting; failures are logged. The returned promise
     * settles once the core answered.
     */
    entity(input: EntityChangeInput): Promise<void> {
      return enqueue(resolve(input));
    },

    /**
     * A topic of the app's own data changed for an account (its labels, its preferences), or
     * for every account using the app (`null`: settings for all, what administrators share).
     */
    topic(accountId: string | null, topic: LiveTopic): Promise<void> {
      return enqueue(Promise.resolve({ kind: 'topic', accountId, topic }));
    },
  };
}

export type CoreChangesClient = ReturnType<typeof createCoreChangesClient>;
