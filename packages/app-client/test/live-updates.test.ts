import { APP_PROTOCOL_PATHS, type EntityTypeList } from '@ismou-workspace/contracts';
import type { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { entityQueryKeys } from '../src/entities/use-entities.ts';
import { createQueryClient } from '../src/http/query-client.ts';
import {
  LIVE_COALESCE_MS,
  LIVE_HIDDEN_CLOSE_MS,
  LIVE_RETRY_MS,
  type LiveUpdatesOptions,
  startLiveUpdates,
  type Visibility,
} from '../src/live/live-updates.ts';

const STREAM_PATH = `${APP_PROTOCOL_PATHS.coreRelay}/changes`;

/** One stream the page opened: what it sent, and the core's end of it. */
interface OpenedStream {
  headers: Headers;
  signal: AbortSignal;
  send(event: string, data: unknown, id?: string): void;
  /** Where the stream stands, as the core says it first. */
  position(id: string): void;
  end(): void;
}

/** A core streaming changes: each request opens a stream the test writes to. */
function stubStream(answer: () => Response | undefined = () => undefined) {
  const streams: OpenedStream[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    expect(new URL(String(input), 'http://web.test').pathname).toBe(STREAM_PATH);
    const refused = answer();
    if (refused) return refused;
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({
      start: (started) => {
        controller = started;
      },
    });
    const encoder = new TextEncoder();
    const signal = init?.signal ?? new AbortController().signal;
    signal.addEventListener('abort', () => controller.error(signal.reason));
    streams.push({
      headers: new Headers(init?.headers),
      signal,
      send: (event, data, id) =>
        controller.enqueue(
          encoder.encode(
            `${id ? `id: ${id}\n` : ''}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
          ),
        ),
      position: (id) => controller.enqueue(encoder.encode(`id: ${id}\n\n`)),
      end: () => controller.close(),
    });
    return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { streams, fetchMock };
}

/** Records the queries the page refetches. */
function watchInvalidations(queryClient: QueryClient) {
  const invalidated: unknown[] = [];
  const original = queryClient.invalidateQueries.bind(queryClient);
  queryClient.invalidateQueries = ((filters?: Parameters<QueryClient['invalidateQueries']>[0]) => {
    invalidated.push(filters?.queryKey ?? 'everything');
    return original(filters);
  }) as typeof queryClient.invalidateQueries;
  return invalidated;
}

const types: EntityTypeList = {
  types: [
    { id: 'calendar.calendar', parent: null },
    { id: 'calendar.event', parent: 'calendar.calendar' },
    { id: 'contacts.contact', parent: null },
  ] as EntityTypeList['types'],
};

/** A client shown until `show(false)`, telling its followers each time it changes. */
function fakeVisibility() {
  let shown = true;
  const listeners = new Set<() => void>();
  const visibility: Visibility = {
    visible: () => shown,
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
  const show = (value: boolean) => {
    shown = value;
    for (const listener of listeners) listener();
  };
  return { visibility, show };
}

function setUp(
  answer?: () => Response | undefined,
  options: Pick<LiveUpdatesOptions, 'onNotification' | 'onStatus'> = {},
) {
  vi.useFakeTimers();
  const stream = stubStream(answer);
  const queryClient = createQueryClient();
  queryClient.setQueryData(entityQueryKeys.types, types);
  const invalidated = watchInvalidations(queryClient);
  const { visibility, show } = fakeVisibility();
  const stop = startLiveUpdates({ queryClient, visibility, ...options });
  return { ...stream, queryClient, invalidated, stop, show };
}

const settle = () => vi.advanceTimersByTimeAsync(LIVE_COALESCE_MS);

let stopLive: (() => void) | undefined;

afterEach(() => {
  stopLive?.();
  stopLive = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('live updates', () => {
  it('refetch the lists of a changed type and of the types living in it, once a burst ends', async () => {
    const { streams, invalidated, stop } = setUp();
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);

    const notice = { providerId: 'calendar', ownerId: 'ada', id: 'c1', change: 'updated' };
    streams[0]?.send('entity', { ...notice, type: 'calendar.calendar' }, 'boot.1');
    streams[0]?.send('entity', { ...notice, type: 'calendar.calendar' }, 'boot.2');
    streams[0]?.send('entity', { ...notice, type: 'contacts.contact' }, 'boot.3');
    await vi.advanceTimersByTimeAsync(0);
    expect(invalidated).toEqual([]);
    await settle();

    expect(invalidated).toEqual([
      ['entities', 'calendar.calendar'],
      ['entities', 'calendar.event'],
      ['entities', 'contacts.contact'],
    ]);
  });

  it('refetch every entity and share on an access change, topics and the platform as they say', async () => {
    const { streams, invalidated, stop } = setUp();
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);

    const notice = { providerId: 'drive', ownerId: 'ada', id: 'f1', type: 'drive.item' };
    streams[0]?.send('entity', { ...notice, change: 'access' });
    streams[0]?.send('topic', { topic: 'labels' });
    streams[0]?.send('platform', { scope: 'apps' });
    streams[0]?.send('platform', { scope: 'account' });
    await settle();

    expect(invalidated).toEqual([
      ['entities'],
      ['entity-sharing'],
      ['given-shares'],
      ['labels'],
      ['entity-types'],
      ['launcher'],
      ['app-session'],
      ['directory'],
    ]);
  });

  it('refetch everything on a reset, and ignore what it can’t read', async () => {
    const { streams, invalidated, stop } = setUp();
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);

    streams[0]?.send('entity', { type: 'not a type' });
    streams[0]?.send('reset', {});
    await settle();

    expect(invalidated).toEqual(['everything']);
  });

  it('open the stream again where it stopped, sooner after a steady stream than a failing one', async () => {
    const { streams, fetchMock, stop } = setUp();
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);

    streams[0]?.send('topic', { topic: 'labels' }, 'boot.9');
    await vi.advanceTimersByTimeAsync(10_000);
    streams[0]?.end();
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.first);
    expect(streams[1]?.headers.get('last-event-id')).toBe('boot.9');

    // Ending at once: the next try waits twice as long.
    streams[1]?.end();
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.first);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    streams[2]?.end();
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.first);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.first);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('resume from where the stream stood, though it heard nothing', async () => {
    const { streams, stop } = setUp();
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);

    streams[0]?.position('boot.4');
    await vi.advanceTimersByTimeAsync(0);
    streams[0]?.end();
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.first);

    expect(streams[1]?.headers.get('last-event-id')).toBe('boot.4');
  });

  it('read the session again when the relay asks to sign in', async () => {
    const { invalidated, stop } = setUp(() => new Response(null, { status: 401 }));
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);

    expect(invalidated).toEqual([['app-session']]);
  });

  it('close the stream of a page hidden for long, and resume it once shown', async () => {
    const { streams, fetchMock, stop, show } = setUp();
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);

    show(false);
    await vi.advanceTimersByTimeAsync(LIVE_HIDDEN_CLOSE_MS);
    expect(streams[0]?.signal.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.last);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    show(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('hand over the notifications they can read', async () => {
    const onNotification = vi.fn();
    const { streams, stop } = setUp(undefined, { onNotification });
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);

    const notice = {
      id: 'n1',
      appId: 'mail',
      appName: 'Mail',
      iconUrl: 'http://mail.test/icon.svg',
      level: 'normal',
      title: 'Ada wrote',
      body: '',
      url: 'http://mail.test/inbox',
      createdAt: '2026-05-04T10:00:00.000Z',
    };
    streams[0]?.send('notification', notice);
    streams[0]?.send('notification', { id: 'n2' });
    await vi.advanceTimersByTimeAsync(0);

    expect(onNotification.mock.calls).toEqual([[notice]]);
  });

  it('say they are lost after a second failure in a row, and open once a stream answers', async () => {
    let failing = true;
    const onStatus = vi.fn();
    const { stop } = setUp(() => (failing ? new Response(null, { status: 502 }) : undefined), {
      onStatus,
    });
    stopLive = stop;
    await vi.advanceTimersByTimeAsync(0);
    expect(onStatus).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.first);
    expect(onStatus.mock.calls).toEqual([['lost']]);
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.first * 2);
    expect(onStatus.mock.calls).toEqual([['lost']]);

    failing = false;
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.first * 4);
    expect(onStatus.mock.calls).toEqual([['lost'], ['open']]);
  });

  it('stop for good once stopped', async () => {
    const { streams, fetchMock, stop } = setUp();
    await vi.advanceTimersByTimeAsync(0);

    stop();
    await vi.advanceTimersByTimeAsync(LIVE_RETRY_MS.last);

    expect(streams[0]?.signal.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
