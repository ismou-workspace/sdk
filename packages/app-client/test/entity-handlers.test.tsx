import {
  CORE_API_PATHS,
  type EntityHandler,
  fillPath,
  parseHandleQuery,
} from '@ismou-workspace/contracts';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleUrl, relayed } from '../src/entities/entities.api.ts';
import { useEntityHandlers } from '../src/entities/use-entities.ts';
import { createQueryClient } from '../src/http/query-client.ts';
import { stubFetch } from '../src/testing/index.ts';

const OPEN_DOCUMENT: EntityHandler = {
  appId: 'office',
  appName: 'Office',
  action: 'open',
  kind: 'document',
  iconUrl: 'http://office.test/icons/document.svg',
  url: 'http://office.test/handle/drive.item/open',
};

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('entity handlers', () => {
  it('lists the handlers of a type through the relay', async () => {
    const path = relayed(fillPath(CORE_API_PATHS.entityHandlers, { type: 'drive.item' }));
    stubFetch({ [`GET ${path}`]: () => Response.json({ handlers: [OPEN_DOCUMENT] }) });

    const { result } = renderHook(() => useEntityHandlers('drive.item'), { wrapper });

    expect(result.current).toEqual([]);
    await waitFor(() => expect(result.current).toEqual([OPEN_DOCUMENT]));
  });

  it('has none when the core can’t tell', async () => {
    const path = relayed(fillPath(CORE_API_PATHS.entityHandlers, { type: 'drive.item' }));
    const fetchMock = stubFetch({
      [`GET ${path}`]: () => Response.json({ error: { message: 'Not found.' } }, { status: 404 }),
    });

    const { result } = renderHook(() => useEntityHandlers('drive.item'), { wrapper });

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(result.current).toEqual([]);
  });

  it('sends to the handling page with the entity, its share and the kind in the query', () => {
    const url = handleUrl(OPEN_DOCUMENT, {
      providerId: 'drive',
      ownerId: 'ada',
      id: 'report',
      via: { type: 'drive.item', id: 'team' },
    });

    const [page, query] = url.split('?');
    expect(page).toBe(OPEN_DOCUMENT.url);
    expect(parseHandleQuery(new URLSearchParams(query))).toEqual({
      providerId: 'drive',
      ownerId: 'ada',
      id: 'report',
      via: 'drive.item:team',
      kind: 'document',
    });
  });
});
