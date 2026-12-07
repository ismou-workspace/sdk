import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  defineEntityType,
  type Entity,
  type EntityList,
  fillPath,
  type ProviderSummary,
} from '@ismou-workspace/contracts';
import { createQueryClient } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { relayed } from '../src/entities/entities.api.ts';
import { EntityPickerDialog } from '../src/entities/entity-picker-dialog.tsx';
import { PlatformProvider } from '../src/platform-provider.tsx';

const OWNER = '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11';

const SESSION: AppSessionState = {
  status: 'authenticated',
  appId: 'artemis',
  account: {
    id: OWNER,
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatar: { kind: 'generated', seed: OWNER },
  },
  permissions: ['drive.item:read'],
  preferences: { locale: 'en' },
  administrator: false,
  coreUrl: 'http://core.test/',
};

const itemType = defineEntityType({
  id: 'drive.item',
  version: 1,
  parent: null,
  titleFields: ['name'],
  data: z.object({
    name: z.string(),
    contentType: z.string().nullable(),
    size: z.number().nullable(),
  }),
  permissions: { read: null, write: 'read', share: 'read' },
  operations: { list: 'read', read: 'read', content: 'read' },
  file: {
    operation: 'content',
    nameField: 'name',
    contentTypeField: 'contentType',
    sizeField: 'size',
  },
  messages: {
    en: {
      name: 'Item',
      plural: 'Items',
      permissions: {
        read: { label: 'Read', description: '' },
        write: { label: 'Write', description: '' },
        share: { label: 'Share', description: '' },
      },
      operations: {},
    },
  },
});

const provider = (id: string, name: string, available = true): ProviderSummary => ({
  id,
  name,
  url: `http://${id}.test/`,
  iconUrl: `http://${id}.test${APP_PROTOCOL_PATHS.icon}`,
  operations: ['list', 'read', 'content'],
  available,
  consented: true,
});

const item = (id: string, name: string, contentType: string | null): Entity => ({
  type: 'drive.item',
  providerId: 'drive',
  ownerId: OWNER,
  id,
  parent: null,
  url: null,
  createdAt: null,
  updatedAt: null,
  data: { name, contentType, size: contentType ? 1200 : null },
  access: { permissions: ['read'], via: null },
});

const ITEMS = [
  item('i1', 'Plan.pdf', 'application/pdf'),
  item('i2', 'Photos', null),
  item('i3', 'Planning.xlsx', 'application/vnd.ms-excel'),
];

const LIST_PATH = relayed(fillPath(CORE_API_PATHS.entities, { type: 'drive.item' }));

function renderPicker() {
  const onPick = vi.fn();
  const onOpenChange = vi.fn();
  const fetchMock = stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(SESSION),
    [`GET ${relayed(CORE_API_PATHS.entityTypes)}`]: () => Response.json({ types: [itemType] }),
    [`GET ${relayed(fillPath(CORE_API_PATHS.entityKinds, { type: 'drive.item' }))}`]: () =>
      Response.json({ kinds: [] }),
    [`GET ${LIST_PATH}`]: ({ url }) => {
      const search = url.searchParams.get('search')?.toLowerCase() ?? '';
      return Response.json({
        providers: [provider('drive', 'Drive'), provider('google', 'Google', false)],
        entities: ITEMS.filter((entity) =>
          (entity.data as { name: string }).name.toLowerCase().includes(search),
        ),
      } satisfies EntityList);
    },
  });
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults([], { retry: false });
  render(
    <QueryClientProvider client={queryClient}>
      <PlatformProvider>
        <EntityPickerDialog
          open
          onOpenChange={onOpenChange}
          type="drive.item"
          title="Add items"
          onPick={onPick}
        />
      </PlatformProvider>
    </QueryClientProvider>,
  );
  return { onPick, onOpenChange, fetchMock };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('EntityPickerDialog', () => {
  it('lists what the account reaches, with each provider, and who can’t be reached', async () => {
    renderPicker();

    await screen.findByRole('checkbox', { name: /Plan\.pdf/ });
    const list = screen.getByRole('list', { name: 'Add items' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual(['Plan.pdfDrive', 'PhotosDrive', 'Planning.xlsxDrive']);
    expect(within(list).getAllByText('Drive')).toHaveLength(3);
    expect(screen.getByText("Google can't be reached right now.")).toBeTruthy();
  });

  it('searches through the relay once the typing pauses', async () => {
    const { fetchMock } = renderPicker();
    await screen.findByRole('checkbox', { name: /Photos/ });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value: 'plan' },
    });

    await waitFor(() => expect(screen.queryByRole('checkbox', { name: /Photos/ })).toBeNull());
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    const searched = fetchMock.mock.calls
      .map(([input]) => new URL(String(input), 'http://web.test'))
      .filter((url) => url.pathname === LIST_PATH)
      .map((url) => url.searchParams.get('search'));
    expect(searched).toEqual([null, 'plan']);
  });

  it('answers the entities picked, with their titles and providers', async () => {
    const { onPick, onOpenChange } = renderPicker();

    fireEvent.click(await screen.findByRole('checkbox', { name: /Plan\.pdf/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Photos/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 2' }));

    expect(onPick).toHaveBeenCalledWith([
      {
        type: 'drive.item',
        providerId: 'drive',
        ownerId: OWNER,
        id: 'i1',
        via: null,
        title: 'Plan.pdf',
        provider: { id: 'drive', name: 'Drive' },
      },
      {
        type: 'drive.item',
        providerId: 'drive',
        ownerId: OWNER,
        id: 'i2',
        via: null,
        title: 'Photos',
        provider: { id: 'drive', name: 'Drive' },
      },
    ]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
