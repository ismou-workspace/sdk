import './support.ts';
import { type EntityTarget, relayed } from '@ismou-workspace/app-client';
import {
  type Account,
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  DEFAULT_PREFERENCES,
  defineEntityType,
  type EntitySharing,
  fillPath,
} from '@ismou-workspace/contracts';
import { createQueryClient } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  EntityShareDialog,
  type EntityShareDialogProps,
} from '../src/entities/entity-share-dialog.tsx';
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

const busyType = defineEntityType({
  id: 'notes.busy',
  version: 1,
  parent: null,
  titleFields: ['text'],
  data: z.object({ text: z.string() }),
  permissions: { read: null, share: 'read' },
  operations: { list: 'read', read: 'read' },
  messages: {
    en: {
      name: 'Busy',
      plural: 'Busy',
      permissions: {
        read: { label: 'Read', description: '' },
        share: { label: 'Share', description: '' },
      },
      operations: {},
    },
  },
});

const boxType = defineEntityType({
  id: 'notes.box',
  version: 1,
  parent: null,
  titleFields: ['text'],
  data: z.object({ text: z.string() }),
  permissions: { read: null, share: 'read' },
  operations: { list: 'read', read: 'read' },
  levels: [
    { id: 'look', permissions: ['read'] },
    { id: 'pass-on', permissions: ['read', 'share'] },
  ],
  messages: {
    en: {
      name: 'Box',
      plural: 'Boxes',
      permissions: {
        read: { label: 'Read', description: '' },
        share: { label: 'Share', description: '' },
      },
      operations: {},
      levels: { look: { name: 'Looks' }, 'pass-on': { name: 'Passes on' } },
    },
  },
});

const target = (type: string, id: string): EntityTarget => ({
  type,
  providerId: 'notes',
  ownerId: ada.id,
  id,
  via: null,
});
const NOTE = target('notes.note', 'note-1');
const OTHER = target('notes.note', 'note-2');
const BUSY = target('notes.busy', 'note-1');

const pathOf = ({ type, providerId, ownerId, id }: EntityTarget, accountId?: string) => {
  const params = { type, providerId, ownerId, entityId: id };
  return relayed(
    accountId
      ? fillPath(CORE_API_PATHS.entityShare, { ...params, accountId })
      : fillPath(CORE_API_PATHS.entityShares, params),
  );
};

function sessionOf(who: Account): AppSessionState {
  return {
    status: 'authenticated',
    appId: 'notes',
    account: who,
    permissions: [
      'notes.note:read',
      'notes.box:share',
      'notes.note:write',
      'notes.note:share',
      'notes.busy:read',
      'notes.busy:share',
      'directory:read',
    ],
    preferences: DEFAULT_PREFERENCES,
    administrator: false,
    coreUrl: 'http://core.test/',
  };
}

const share = (who: Account, permissions: string[]) => ({
  account: who,
  permissions,
  grantedBy: ada,
  grantedAt: '2026-01-01T00:00:00.000Z',
});

const sharingOf = (changes: Partial<EntitySharing> = {}): EntitySharing => ({
  owner: ada,
  shares: [share(grace, ['read', 'write'])],
  inherited: [],
  permissions: ['read', 'write', 'share'],
  ...changes,
});

/** Renders the dialog over the sharings of some things, taking their changes. */
function renderDialog(
  who: Account,
  things: [EntityTarget, EntitySharing][],
  props: Partial<EntityShareDialogProps> = {},
) {
  const onLeft = vi.fn();
  const onClose = vi.fn();
  const all = [ada, grace, linus];
  const routes = Object.fromEntries(
    things.flatMap(([thing, sharing]) => [
      [`GET ${pathOf(thing)}`, () => Response.json(sharing)],
      ...all.flatMap((account) => [
        [`PUT ${pathOf(thing, account.id)}`, () => Response.json(sharing)],
        [`DELETE ${pathOf(thing, account.id)}`, () => new Response(null, { status: 204 })],
      ]),
    ]),
  );
  const fetchMock = stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(sessionOf(who)),
    [`GET ${relayed(CORE_API_PATHS.entityTypes)}`]: () =>
      Response.json({ types: [noteType, busyType, boxType] }),
    [`GET ${relayed(CORE_API_PATHS.directory)}`]: () => Response.json({ accounts: [grace, linus] }),
    [`GET ${relayed(CORE_API_PATHS.directorySuggestions)}`]: () =>
      Response.json({ accounts: [grace, linus] }),
    ...routes,
  });
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults([], { retry: false });
  render(
    <QueryClientProvider client={queryClient}>
      <PlatformProvider live={false}>
        <EntityShareDialog
          open
          onClose={onClose}
          onLeft={onLeft}
          title="Share “Note”"
          text="Everyone added reads it."
          targets={things.map(([thing]) => thing).filter((thing) => thing.type === 'notes.note')}
          {...props}
        />
      </PlatformProvider>
    </QueryClientProvider>,
  );
  /** The changes sent, as `METHOD path`, and their bodies. */
  const sent = () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT' || init?.method === 'DELETE')
      .map(([input, init]) => [
        `${init?.method} ${new URL(String(input), 'http://web.test').pathname}`,
        init?.body ? JSON.parse(String(init.body)) : undefined,
      ]);
  return { sent, onLeft, onClose };
}

const rows = async () =>
  within(await screen.findByRole('list', { name: 'Who has access' }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

const pick = async (person: string, level: string) => {
  fireEvent.keyDown(
    await screen.findByRole('button', { name: new RegExp(`^Access of ${person}:`) }),
    { key: 'Enter' },
  );
  fireEvent.click(await screen.findByRole('menuitemcheckbox', { name: new RegExp(level) }));
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('EntityShareDialog', () => {
  it('shows who has access, with levels worked out from the type', async () => {
    renderDialog(ada, [[NOTE, sharingOf()]]);

    await waitFor(async () =>
      expect(await rows()).toEqual(['Youada@example.comOwner', 'Gracegrace@example.comEditor']),
    );
    expect(screen.getByText('Everyone added reads it.')).toBeDefined();
  });

  it('proposes people before anything is typed, and shares with one at the first level', async () => {
    const { sent } = renderDialog(ada, [[NOTE, sharingOf()]]);

    fireEvent.click(await screen.findByRole('button', { name: 'Add Linus' }));
    expect(screen.queryByRole('button', { name: 'Add Grace' })).toBeNull();

    await waitFor(() =>
      expect(sent()).toEqual([[`PUT ${pathOf(NOTE, linus.id)}`, { permissions: ['read'] }]]),
    );
  });

  it('shares several things at once, a level that differs showing “Mixed”', async () => {
    const { sent } = renderDialog(ada, [
      [NOTE, sharingOf()],
      [OTHER, sharingOf({ shares: [share(grace, ['read'])] })],
    ]);

    await waitFor(async () => expect((await rows())[1]).toBe('Gracegrace@example.comMixed'));
    await pick('Grace', 'Viewer');

    await waitFor(() =>
      expect(sent()).toEqual([
        [`PUT ${pathOf(NOTE, grace.id)}`, { permissions: ['read'] }],
        [`PUT ${pathOf(OTHER, grace.id)}`, { permissions: ['read'] }],
      ]),
    );
  });

  it('lists last, without a control, who reaches it through what holds it', async () => {
    renderDialog(ada, [
      [
        NOTE,
        sharingOf({
          inherited: [
            {
              account: linus,
              permissions: ['read'],
              from: { type: 'notes.note', id: 'folder', entity: null },
            },
          ],
        }),
      ],
    ]);

    await waitFor(async () =>
      expect((await rows()).at(-1)).toBe('LinusThrough what holds itViewer'),
    );
    expect(screen.queryByRole('button', { name: /Access of Linus/ })).toBeNull();
  });

  it('offers a share of another type first, giving it before taking the other away', async () => {
    const { sent } = renderDialog(
      ada,
      [
        [NOTE, sharingOf()],
        [BUSY, sharingOf({ shares: [], permissions: ['read', 'share'] })],
      ],
      {
        extraLevel: { label: 'Busy times only', hint: 'Sees when', targetOf: () => BUSY },
      },
    );

    await screen.findByRole('list', { name: 'Who has access' });
    await pick('Grace', 'Busy times only');

    await waitFor(() =>
      expect(sent()).toEqual([
        [`PUT ${pathOf(BUSY, grace.id)}`, { permissions: ['read'] }],
        [`DELETE ${pathOf(NOTE, grace.id)}`, undefined],
      ]),
    );
  });

  it('lets someone who may not share see the list, and leave', async () => {
    const { sent, onLeft, onClose } = renderDialog(grace, [
      [NOTE, sharingOf({ permissions: ['read', 'write'] })],
    ]);

    expect(await screen.findByText('Only managers can change this list.')).toBeDefined();
    expect(screen.queryByPlaceholderText('A name, an address')).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Leave' }));
    const question = await screen.findByRole('dialog', { name: 'Leave?' });
    fireEvent.click(within(question).getByRole('button', { name: 'Leave' }));

    await waitFor(() => expect(onLeft).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
    expect(sent()).toEqual([[`DELETE ${pathOf(NOTE, grace.id)}`, undefined]]);
  });

  it('words a type’s own levels, when it declares them', async () => {
    const box = target('notes.box', 'box-1');
    renderDialog(
      ada,
      [[box, sharingOf({ shares: [share(grace, ['read'])], permissions: ['read', 'share'] })]],
      { targets: [box] },
    );

    await waitFor(async () => expect((await rows())[1]).toBe('Gracegrace@example.comLooks'));
    await pick('Grace', 'Passes on');
  });

  it('names no one for an owner whose account is gone', async () => {
    renderDialog(ada, [[NOTE, sharingOf({ owner: null })]]);

    await waitFor(async () =>
      expect((await rows())[0]).toBe('Deleted accountThe owner’s account no longer existsOwner'),
    );
  });
});
