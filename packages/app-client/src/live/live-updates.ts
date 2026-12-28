import {
  CHANGE_EVENTS,
  CORE_CHANGE_PATHS,
  type EntityNotice,
  EntityNoticeSchema,
  type EntityTypeList,
  type NotificationNotice,
  NotificationNoticeSchema,
  PlatformNoticeSchema,
  TopicNoticeSchema,
} from '@ismou-workspace/contracts';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { createParser, type EventSourceMessage } from 'eventsource-parser';
import { DIRECTORY_QUERY_KEY } from '../directory/directory.api.ts';
import { relayed } from '../entities/entities.api.ts';
import { entityQueryKeys } from '../entities/use-entities.ts';
import { LAUNCHER_QUERY_KEY } from '../launcher/launcher.api.ts';
import { APP_SESSION_QUERY_KEY } from '../session/app-session.api.ts';
import { appTransport } from '../transport/app-transport.ts';

/** How long notices gather before their queries refetch: a burst refetches once. */
export const LIVE_COALESCE_MS = 250;

/** A page hidden this long closes its stream; shown again, it resumes where it stopped. */
export const LIVE_HIDDEN_CLOSE_MS = 5 * 60_000;

/** The first wait before opening the stream again, doubled on each failure up to the last. */
export const LIVE_RETRY_MS = { first: 1000, last: 60_000 } as const;

/**
 * A stream ending sooner than this failed: the next waits longer. One lasting longer ended as
 * the core ends them all, its token expiring: it opens again after the first wait.
 */
const LIVE_STEADY_MS = 10_000;

/** Every entity query, of every type. */
const ALL_ENTITIES_QUERY_KEY = ['entities'] as const;

/**
 * Whether the client is in front of the person: a page's tab shown, a mobile app in the
 * foreground. Hidden long enough, the stream closes; shown again, it resumes.
 */
export interface Visibility {
  visible(): boolean;
  /** Calls `onChange` each time it may have changed; answers what stops that. */
  subscribe(onChange: () => void): () => void;
}

export interface LiveUpdatesOptions {
  queryClient: QueryClient;
  visibility: Visibility;
  /** A notification for the account, of this app (the core's own pages hear them all). */
  onNotification?: (notice: NotificationNotice) => void;
  /** `lost` after the second failure in a row to get a stream, `open` once one answers. */
  onStatus?: (status: LiveStatus) => void;
}

export type LiveStatus = 'open' | 'lost';

/**
 * The types whose lists an entity notice touches: its own, and every type living in it (a
 * calendar's events, a folder's items), from the entity types already read.
 */
function touchedTypes(queryClient: QueryClient, type: string): string[] {
  const types = queryClient.getQueryData<EntityTypeList>(entityQueryKeys.types)?.types ?? [];
  const touched = new Set([type]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const candidate of types) {
      if (candidate.parent && touched.has(candidate.parent) && !touched.has(candidate.id)) {
        touched.add(candidate.id);
        grew = true;
      }
    }
  }
  return [...touched];
}

/**
 * Keeps the client's queries fresh while it is open (see docs/architecture/live-updates.md):
 * reads the core's stream of changes through the app's relay, with the runtime's transport, and
 * refetches the queries each notice touches. Returns what stops it.
 */
export function startLiveUpdates({
  queryClient,
  visibility,
  onNotification,
  onStatus,
}: LiveUpdatesOptions): () => void {
  let stopped = false;
  let lastEventId: string | undefined;
  let connection: AbortController | undefined;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let hiddenTimer: ReturnType<typeof setTimeout> | undefined;
  let retryMs: number = LIVE_RETRY_MS.first;
  let status: LiveStatus | undefined;
  let failures = 0;

  function report(next: LiveStatus) {
    if (next === status) return;
    status = next;
    onStatus?.(next);
  }

  // What the notices gathered so far refetch.
  let pendingKeys = new Map<string, QueryKey>();
  let pendingReset = false;
  let flushTimer: ReturnType<typeof setTimeout> | undefined;

  function flush() {
    flushTimer = undefined;
    const keys = [...pendingKeys.values()];
    const reset = pendingReset;
    pendingKeys = new Map();
    pendingReset = false;
    if (reset) {
      void queryClient.invalidateQueries();
      return;
    }
    for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
  }

  function refetch(...queryKeys: QueryKey[]) {
    for (const queryKey of queryKeys) pendingKeys.set(JSON.stringify(queryKey), queryKey);
    flushTimer ??= setTimeout(flush, LIVE_COALESCE_MS);
  }

  function refetchEverything() {
    pendingReset = true;
    flushTimer ??= setTimeout(flush, LIVE_COALESCE_MS);
  }

  function onEntity(notice: EntityNotice) {
    if (notice.change === 'access') {
      // A share given or taken: what the account reaches changed, whatever the type.
      refetch(ALL_ENTITIES_QUERY_KEY, entityQueryKeys.allSharing, entityQueryKeys.allGivenShares);
      return;
    }
    refetch(...touchedTypes(queryClient, notice.type).map(entityQueryKeys.lists));
  }

  function onMessage({ event, data }: EventSourceMessage) {
    let body: unknown;
    try {
      body = JSON.parse(data);
    } catch {
      return;
    }
    switch (event) {
      case CHANGE_EVENTS.entity: {
        const notice = EntityNoticeSchema.safeParse(body);
        if (notice.success) onEntity(notice.data);
        return;
      }
      case CHANGE_EVENTS.topic: {
        const notice = TopicNoticeSchema.safeParse(body);
        if (notice.success) refetch([notice.data.topic]);
        return;
      }
      case CHANGE_EVENTS.platform: {
        const notice = PlatformNoticeSchema.safeParse(body);
        if (!notice.success) return;
        if (notice.data.scope === 'apps') refetch(entityQueryKeys.types, LAUNCHER_QUERY_KEY);
        else {
          refetch(APP_SESSION_QUERY_KEY, DIRECTORY_QUERY_KEY, entityQueryKeys.allGivenShares);
        }
        return;
      }
      case CHANGE_EVENTS.notification: {
        const notice = NotificationNoticeSchema.safeParse(body);
        if (notice.success) onNotification?.(notice.data);
        return;
      }
      case CHANGE_EVENTS.reset:
        refetchEverything();
        return;
    }
  }

  function retryLater(delayMs: number) {
    if (stopped || retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      void connect();
    }, delayMs);
  }

  async function connect() {
    if (stopped || connection || !visibility.visible()) return;
    const current = new AbortController();
    connection = current;
    let openedAt: number | undefined;
    // The core answered, though with no stream: nothing is lost.
    let signedOut = false;
    try {
      const headers: Record<string, string> = { accept: 'text/event-stream' };
      if (lastEventId) headers['last-event-id'] = lastEventId;
      const response = await appTransport().fetch(relayed(CORE_CHANGE_PATHS.stream), {
        headers,
        cache: 'no-store',
        signal: current.signal,
      });
      if (response.status === 401) {
        // Signed out, or the session ended: the platform takes the page to sign-in.
        signedOut = true;
        void queryClient.invalidateQueries({ queryKey: APP_SESSION_QUERY_KEY });
        return;
      }
      if (!response.ok || !response.body) return;
      openedAt = Date.now();
      failures = 0;
      report('open');
      // Every id counts, the position the core gives first included: a page that heard
      // nothing yet resumes from there.
      const parser = createParser({
        onEvent: onMessage,
        onId: (id) => {
          lastEventId = id;
        },
      });
      // A decoder rather than `TextDecoderStream`, which not every runtime has (React Native).
      const decoder = new TextDecoder();
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parser.feed(decoder.decode(value, { stream: true }));
      }
    } catch {
      // Unreachable, or closed: retried below unless it was stopped on purpose.
    } finally {
      if (connection === current) connection = undefined;
      if (!current.signal.aborted) {
        if (openedAt === undefined && !signedOut && ++failures === 2) report('lost');
        const steady = openedAt !== undefined && Date.now() - openedAt >= LIVE_STEADY_MS;
        if (steady) retryMs = LIVE_RETRY_MS.first;
        retryLater(retryMs);
        if (!steady) retryMs = Math.min(retryMs * 2, LIVE_RETRY_MS.last);
      }
    }
  }

  function disconnect() {
    connection?.abort();
    connection = undefined;
    clearTimeout(retryTimer);
    retryTimer = undefined;
  }

  function onVisibilityChange() {
    clearTimeout(hiddenTimer);
    hiddenTimer = undefined;
    if (!visibility.visible()) {
      hiddenTimer = setTimeout(disconnect, LIVE_HIDDEN_CLOSE_MS);
    } else {
      void connect();
    }
  }

  const stopFollowing = visibility.subscribe(onVisibilityChange);
  void connect();

  return () => {
    stopped = true;
    stopFollowing();
    clearTimeout(hiddenTimer);
    clearTimeout(flushTimer);
    disconnect();
  };
}
