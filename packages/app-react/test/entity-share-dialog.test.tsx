import { relayed } from '@ismou-workspace/app-client';
import {
  type Account,
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  defineEntityType,
  type Entity,
  type EntitySharing,
  fillPath,
} from '@ismou-workspace/contracts';
import { createQueryClient } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { EntityShareDialog } from '../src/entities/entity-share-dialog.tsx';
import { PlatformProvider } from '../src/platform-provider.tsx';

const account = (id: string, name: string): Account => ({
  id,
  name,
  email: `${name.toLowerCase()}@example.com`,
  avatar: { kind: 'generated', seed: id },
});

const ada = account('1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11', 'Ada');
const grace = account('3a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d', 'Grace');
const linus = account('6b7c8d9e-0f1a-4b2c-9d3e-4f5a6b7c8d9e', 'Linus');

const noteType = defineEntityType({
  id: 'notes.note',
  version: 1,
  parent: null,
  titleFields: ['text'],
  data: z.object({ text: z.string() }),
  permissions: { read: null, write: 'read', share: 'read' },
  operations: { list: 'read', read: 'read', update: 'write' },
  messages: {
    en: {
      name: 'Note',
      plural: 'Notes',
      permissions: {
        read: { label: 'Read', description: '' },
        write: { label: 'Write', description: '' },
        share: { label: 'Share', description: '' },
      },
      operations: {},
    },
  },
});

const note = (
  permissions: string[],
): Pick<Entity, 'type' | 'providerId' | 'ownerId' | 'id' | 'access'> => ({
  type: noteType.id,
  providerId: 'notes',
  ownerId: ada.id,
  id: 'note-1',
  access: { permissions, via: null },
});

const ref = { type: noteType.id, providerId: 'notes', ownerId: ada.id, entityId: 'note-1' };
const SHARES_PATH = relayed(fillPath(CORE_API_PATHS.entityShares, ref));
const sharePath = (accountId: string) =>
  relayed(fillPath(CORE_API_PATHS.entityShare, { ...ref, accountId }));

function sessionOf(who: Account): AppSessionState {
  return {
    status: 'authenticated',
    appId: 'notes',
    account: who,
    permissions: ['notes.note:read', 'notes.note:write', 'notes.note:share', 'directory:read'],
    preferences: { locale: 'en' },
    administrator: false,
    coreUrl: 'http://core.test/',
  };
}

function renderDialog(who: Account, sharing: EntitySharing) {
  const onLeft = vi.fn();
  const onChanged = vi.fn();
  const fetchMock = stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(sessionOf(who)),
    [`GET ${relayed(CORE_API_PATHS.entityTypes)}`]: () => Response.json({ types: [noteType] }),
    [`GET ${SHARES_PATH}`]: () => Response.json(sharing),
    [`GET ${relayed(CORE_API_PATHS.directory)}`]: () => Response.json({ accounts: [grace, linus] }),
    [`PUT ${sharePath(linus.id)}`]: () =>
      Response.json({
        ...sharing,
        shares: [
          ...sharing.shares,
          {
            account: linus,
            permissions: ['read'],
            grantedBy: who,
            grantedAt: new Date().toISOString(),
          },
        ],
      } satisfies EntitySharing),
    [`DELETE ${sharePath(grace.id)}`]: () => new Response(null, { status: 204 }),
  });
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults([], { retry: false });
  render(
    <QueryClientProvider client={queryClient}>
      <PlatformProvider>
        <EntityShareDialog
          open
          onOpenChange={() => {}}
          title="Share “Note”"
          entity={note(sharing.permissions)}
          onChanged={onChanged}
          onLeft={onLeft}
        />
      </PlatformProvider>
    </QueryClientProvider>,
  );
  return { fetchMock, onLeft, onChanged };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const SHARED_WITH_GRACE: EntitySharing = {
  owner: ada,
  shares: [
    {
      account: grace,
      permissions: ['read', 'write'],
      grantedBy: ada,
      grantedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  permissions: ['read', 'write', 'share'],
};

describe('EntityShareDialog', () => {
  it('shows who has access, with levels worked out from the type', async () => {
    renderDialog(ada, SHARED_WITH_GRACE);

    const list = await screen.findByRole('list', { name: 'People with access' });
    await waitFor(() =>
      expect(
        within(list)
          .getAllByRole('listitem')
          .map((row) => row.textContent),
      ).toEqual(['AdaYouada@example.comOwner', 'Gracegrace@example.comWriter']),
    );
  });

  it('shares the permissions of the level picked', async () => {
    const { fetchMock, onChanged } = renderDialog(ada, SHARED_WITH_GRACE);

    fireEvent.change(await screen.findByPlaceholderText('Add people by name or email'), {
      target: { value: 'li' },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Add Linus' }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT');
    expect(JSON.parse(String(put?.[1]?.body))).toEqual({ permissions: ['read'] });
  });

  it('lets someone who may not share leave', async () => {
    const { onLeft } = renderDialog(grace, {
      ...SHARED_WITH_GRACE,
      permissions: ['read', 'write'],
    });

    expect(await screen.findByRole('list', { name: 'People with access' })).toBeTruthy();
    expect(screen.queryByPlaceholderText('Add people by name or email')).toBeNull();
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Writer' }), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Leave' }));

    await waitFor(() => expect(onLeft).toHaveBeenCalled());
  });
});
