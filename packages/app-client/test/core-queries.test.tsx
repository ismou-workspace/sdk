import { CORE_API_PATHS, fillPath } from '@ismou-workspace/contracts';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDirectorySuggestions } from '../src/directory/use-directory-suggestions.ts';
import { relayed } from '../src/entities/entities.api.ts';
import { entityKey, useGivenShares } from '../src/entities/use-entities.ts';
import { createQueryClient } from '../src/http/query-client.ts';
import { useSetCompactRows } from '../src/preferences/preferences.api.ts';
import { APP_SESSION_QUERY_KEY } from '../src/session/app-session.api.ts';
import { stubFetch } from '../src/testing/index.ts';
import { useUsageSummary } from '../src/usage/usage.api.ts';
import { session, withSession } from './support/entities.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('given shares', () => {
  it('are by entity, and empty while loading', async () => {
    const path = relayed(fillPath(CORE_API_PATHS.givenShares, { type: 'drive.item' }));
    const ref = { type: 'drive.item', providerId: 'drive', ownerId: session.account.id, id: 'f' };
    stubFetch({
      [`GET ${path}`]: () =>
        Response.json({ shares: [{ entity: ref, accounts: [session.account] }] }),
    });

    const { result } = renderHook(() => useGivenShares('drive.item'), { wrapper: withSession() });

    expect(result.current.size).toBe(0);
    await waitFor(() => expect(result.current.get(entityKey(ref))).toEqual([session.account]));
  });
});

describe('directory suggestions', () => {
  it('come from the core’s directory', async () => {
    const path = relayed(CORE_API_PATHS.directorySuggestions);
    stubFetch({ [`GET ${path}`]: () => Response.json({ accounts: [session.account] }) });

    const { result } = renderHook(() => useDirectorySuggestions(), { wrapper: withSession() });

    await waitFor(() => expect(result.current).toEqual([session.account]));
  });
});

describe('usage', () => {
  it('is asked only once wanted', async () => {
    const path = relayed(CORE_API_PATHS.usageSummary);
    const usage = { usedBytes: 10, totalBytes: null };
    const fetchMock = stubFetch({ [`GET ${path}`]: () => Response.json(usage) });

    const { result, rerender } = renderHook((enabled) => useUsageSummary({ enabled }), {
      wrapper: withSession(),
      initialProps: false,
    });
    expect(fetchMock).not.toHaveBeenCalled();

    rerender(true);
    await waitFor(() => expect(result.current).toEqual(usage));
  });
});

describe('compact rows', () => {
  const path = `PATCH ${relayed(CORE_API_PATHS.displayPreferences)}`;

  function setUp(answer: () => Response | Promise<Response>) {
    stubFetch({ [path]: answer });
    const queryClient = createQueryClient();
    const { result } = renderHook(useSetCompactRows, { wrapper: withSession(queryClient) });
    const shown = () =>
      queryClient.getQueryData<typeof session>(APP_SESSION_QUERY_KEY)?.preferences.compactRows;
    return { set: result.current, shown };
  }

  it('change the session at once', async () => {
    let answer!: (response: Response) => void;
    const { set, shown } = setUp(() => new Promise((resolve) => (answer = resolve)));

    set(true);

    await waitFor(() => expect(shown()).toBe(true));
    await waitFor(() => expect(answer).toBeDefined());
    answer(Response.json({ ...session.preferences, compactRows: true }));
  });

  it('go back when the core refuses', async () => {
    let refuse!: (response: Response) => void;
    const { set, shown } = setUp(() => new Promise((resolve) => (refuse = resolve)));

    set(true);
    await waitFor(() => expect(refuse).toBeDefined());
    expect(shown()).toBe(true);
    refuse(Response.json({ error: { message: 'No.' } }, { status: 403 }));

    await waitFor(() => expect(shown()).toBe(false));
  });
});
