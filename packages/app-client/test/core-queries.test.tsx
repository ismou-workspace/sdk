import { CORE_API_PATHS, fillPath } from '@ismou-workspace/contracts';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDirectorySuggestions } from '../src/directory/use-directory-suggestions.ts';
import { relayed } from '../src/entities/entities.api.ts';
import { entityKey, useGivenShares } from '../src/entities/use-entities.ts';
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
