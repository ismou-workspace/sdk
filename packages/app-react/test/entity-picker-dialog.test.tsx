import './support.ts';
import { relayed } from '@ismou-workspace/app-client';
import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  DEFAULT_PREFERENCES,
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
import {
  EntityPickerDialog,
  type EntityPickerDialogProps,
} from '../src/entities/entity-picker-dialog.tsx';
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
  preferences: DEFAULT_PREFERENCES,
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
  external: false,
  active: true,
  writable: true,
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
  place: null,
  access: { permissions: ['read'], via: null },
});

const ITEMS = [
  item('i1', 'Plan.pdf', 'application/pdf'),
  item('i2', 'Photos', null),
  item('i3', 'Planning.xlsx', 'application/vnd.ms-excel'),
];

const LIST_PATH = relayed(fillPath(CORE_API_PATHS.entities, { type: 'drive.item' }));

function renderPicker(props: Partial<EntityPickerDialogProps> = {}) {
  const onPick = vi.fn();
  const onClose = vi.fn();
  const silent = props.filter === undefined;
  const fetchMock = stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(SESSION),
    [`GET ${relayed(CORE_API_PATHS.entityTypes)}`]: () => Response.json({ types: [itemType] }),
    [`GET ${LIST_PATH}`]: ({ url }) => {
      const search = url.searchParams.get('search')?.toLowerCase() ?? '';
      return Response.json({
        providers: [provider('drive', 'Drive'), provider('google', 'Google', !silent)],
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
          onClose={onClose}
          types={['drive.item']}
          multiple
          title="Add items"
          onPick={onPick}
          {...props}
        />
      </PlatformProvider>
    </QueryClientProvider>,
  );
  return { onPick, onClose, fetchMock };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('EntityPickerDialog', () => {
  it('lists what the account reaches as cards, and says who can’t be reached', async () => {
    renderPicker();

    await screen.findByRole('checkbox', { name: 'Select Plan.pdf' });
    const list = screen.getByRole('list', { name: 'Add items' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText("Google can't be reached right now.")).toBeTruthy();
  });

  it('searches through the relay once the typing pauses', async () => {
    const { fetchMock } = renderPicker();
    await screen.findByRole('checkbox', { name: 'Select Photos' });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value: 'plan' },
    });

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Photos' })).toBeNull());
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    const searched = fetchMock.mock.calls
      .map(([input]) => new URL(String(input), 'http://web.test'))
      .filter((url) => url.pathname === LIST_PATH)
      .map((url) => url.searchParams.get('search'));
    expect(searched).toEqual([null, 'plan']);
  });

  it('answers several entities picked, with their titles and providers', async () => {
    const { onPick, onClose } = renderPicker();

    fireEvent.click(await screen.findByRole('checkbox', { name: 'Select Plan.pdf' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Photos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 2' }));

    const picked = (id: string, title: string) => ({
      type: 'drive.item',
      providerId: 'drive',
      ownerId: OWNER,
      id,
      via: null,
      title,
      provider: { id: 'drive', name: 'Drive' },
    });
    expect(onPick).toHaveBeenCalledWith([picked('i1', 'Plan.pdf'), picked('i2', 'Photos')], '');
    expect(onClose).toHaveBeenCalled();
  });

  it('answers at once for one pick, leaving out what is filtered', async () => {
    const { onPick } = renderPicker({
      multiple: false,
      filter: (entity) => entity.id !== 'i2',
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Planning.xlsx' }));

    expect(screen.queryByRole('button', { name: 'Photos' })).toBeNull();
    expect(onPick).toHaveBeenCalledWith([expect.objectContaining({ id: 'i3' })], '');
  });

  it('passes on the note written with the pick', async () => {
    const { onPick } = renderPicker({ multiple: false, note: { label: 'A word' } });

    fireEvent.click(await screen.findByRole('button', { name: 'Photos' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'A word' }), {
      target: { value: 'for you ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onPick).toHaveBeenCalledWith([expect.objectContaining({ id: 'i2' })], 'for you');
  });
});
