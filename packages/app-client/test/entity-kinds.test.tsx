import { CORE_API_PATHS, type EntityKind, fillPath } from '@ismou-workspace/contracts';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { relayed } from '../src/entities/entities.api.ts';
import { useEntityKinds } from '../src/entities/use-entities.ts';
import { createQueryClient } from '../src/http/query-client.ts';
import { stubFetch } from '../src/testing/index.ts';

const DOCUMENT: EntityKind = {
  appId: 'office',
  appName: 'Office',
  kind: 'document',
  iconUrl: 'http://office.test/icons/document.svg',
  hasTemplate: true,
};

const KINDS = relayed(fillPath(CORE_API_PATHS.entityKinds, { type: 'drive.item' }));

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('entity kinds', () => {
  it('lists the kinds the apps support through the relay', async () => {
    stubFetch({ [`GET ${KINDS}`]: () => Response.json({ kinds: [DOCUMENT] }) });

    const { result } = renderHook(() => useEntityKinds('drive.item'), { wrapper });

    expect(result.current).toEqual([]);
    await waitFor(() => expect(result.current).toEqual([DOCUMENT]));
  });

  it('has none when the core can’t tell', async () => {
    const fetchMock = stubFetch({
      [`GET ${KINDS}`]: () => Response.json({ error: { message: 'Not found.' } }, { status: 404 }),
    });

    const { result } = renderHook(() => useEntityKinds('drive.item'), { wrapper });

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(result.current).toEqual([]);
  });
});
