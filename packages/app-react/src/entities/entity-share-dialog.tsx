import {
  type Account,
  type Entity,
  type EntitySharing,
  grantableLevels,
  levelPermissions,
  SHARE_PERMISSION,
  type ShareLevel,
  shareLevelOf,
  typePermission,
} from '@ismou-workspace/contracts';
import type { ShareDialogLevel } from '@ismou-workspace/translations';
import { ShareDialog, type ShareLevelOption, type SharePerson } from '@ismou-workspace/ui';
import { useTranslator } from '@ismou-workspace/web-kit';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type * as React from 'react';
import { useState } from 'react';
import { useAppSession } from '../use-app-session.ts';
import { useDirectorySearch } from '../use-directory-search.ts';
import { deleteEntityShare, fetchEntitySharing, updateEntityShare } from './entities.api.ts';
import { entityKey, entityQueryKeys, entityTarget, useEntityTypes } from './use-entities.ts';

function toPerson(account: Account): SharePerson {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    avatarSeed: account.avatar.kind === 'generated' ? account.avatar.seed : account.id,
    avatarUrl: account.avatar.kind === 'file' ? account.avatar.url : undefined,
  };
}

type SharedEntity = Pick<Entity, 'type' | 'providerId' | 'ownerId' | 'id' | 'access'>;

export interface EntityShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** E.g. `Share “Work”`. */
  title: string;
  description?: React.ReactNode;
  /** Extra information under the list, e.g. access inherited from a parent. */
  note?: React.ReactNode;
  entity: SharedEntity;
  /** After any change: what the app's lists show may have changed. */
  onChanged?: () => void;
  /** Once the signed-in account left the entity: it no longer reaches it. */
  onLeft?: () => void;
}

type ShareDialogBodyProps = Omit<EntityShareDialogProps, 'open'>;

/** Mounted while open, so the search starts blank every time. */
function ShareDialogBody({
  onOpenChange,
  title,
  description,
  note,
  entity,
  onChanged,
  onLeft,
}: ShareDialogBodyProps) {
  const session = useAppSession();
  const translator = useTranslator();
  const queryClient = useQueryClient();
  const definition = useEntityTypes()?.get(entity.type);
  const [search, setSearch] = useState('');
  const directory = useDirectorySearch(search);
  const target = entityTarget(entity);
  const queryKey = entityQueryKeys.sharing(entity.type, entityKey(entity));

  const sharing = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchEntitySharing(target, signal),
  });
  const share = useMutation({
    mutationFn: ({ accountId, level }: { accountId: string; level: ShareLevel }) =>
      updateEntityShare(target, accountId, {
        permissions: definition ? levelPermissions(definition, level) : [],
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData<EntitySharing>(queryKey, updated);
      onChanged?.();
    },
  });
  const unshare = useMutation({
    mutationFn: (accountId: string) => deleteEntityShare(target, accountId),
    onSuccess: (_result, accountId) => {
      queryClient.setQueryData<EntitySharing>(
        queryKey,
        (current) =>
          current && {
            ...current,
            shares: current.shares.filter((entry) => entry.account.id !== accountId),
          },
      );
      onChanged?.();
    },
  });

  const data = sharing.data;
  const held = data?.permissions ?? entity.access.permissions;
  const grantable = definition ? grantableLevels(definition, held) : [];
  const memberLevel = (permissions: readonly string[]): ShareDialogLevel =>
    definition ? shareLevelOf(definition, permissions) : 'custom';
  const members = data?.shares.map((entry) => ({
    person: toPerson(entry.account),
    level: memberLevel(entry.permissions),
  }));
  // A level nobody can pick still shows on the members holding it.
  const shown = new Set<ShareDialogLevel>([...grantable, ...(members ?? []).map((m) => m.level)]);
  const levels = [...shown].map(
    (level): ShareLevelOption<ShareDialogLevel> => ({
      value: level,
      label: translator.shareLevelLabel(level),
      description: translator.shareLevelDescription(level),
    }),
  );
  const canShare =
    held.includes(SHARE_PERMISSION) &&
    session.permissions.includes(typePermission(entity.type, SHARE_PERMISSION)) &&
    grantable.length > 0;
  const isGrantable = (level: ShareDialogLevel): level is ShareLevel =>
    (grantable as readonly string[]).includes(level);

  return (
    <ShareDialog
      open
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      note={note}
      currentPersonId={session.account.id}
      owner={data ? data.owner && toPerson(data.owner) : undefined}
      ownerLabel={translator.shareLevelLabel('owner')}
      members={members}
      levels={levels}
      canManage={canShare}
      loadError={sharing.error}
      changeError={share.error ?? unshare.error}
      saving={share.isPending || unshare.isPending}
      search={search}
      onSearchChange={setSearch}
      searchResults={directory.accounts?.map(toPerson)}
      searchError={directory.error}
      onAdd={(person, level) => {
        if (!isGrantable(level)) return;
        unshare.reset();
        share.mutate({ accountId: person.id, level }, { onSuccess: () => setSearch('') });
      }}
      onChangeLevel={(accountId, level) => {
        if (!isGrantable(level)) return;
        unshare.reset();
        share.mutate({ accountId, level });
      }}
      onRemove={(accountId) => {
        share.reset();
        unshare.mutate(accountId, {
          onSuccess: () => {
            if (accountId !== session.account.id) return;
            onOpenChange(false);
            onLeft?.();
          },
        });
      }}
    />
  );
}

/**
 * The share dialog of any entity, whatever its type and provider: who reaches it and with which
 * level, kept by the core. Levels are worked out from the entity's type; an account shares only
 * what it holds, and anyone may leave.
 */
export function EntityShareDialog({ open, ...props }: EntityShareDialogProps) {
  return open ? <ShareDialogBody {...props} /> : null;
}
