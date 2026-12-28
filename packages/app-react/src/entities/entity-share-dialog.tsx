import {
  deleteEntityShare,
  type EntityTarget,
  entityKey,
  entityQueryKeys,
  fetchEntitySharing,
  updateEntityShare,
  useAppSession,
  useDirectorySearch,
  useDirectorySuggestions,
  useEntityTypes,
} from '@ismou-workspace/app-client';
import {
  type Account,
  type Entity,
  entityTitleOf,
  grantableLevels,
  levelPermissions,
  SHARE_PERMISSION,
  shareLevelsOf,
  typePermission,
} from '@ismou-workspace/contracts';
import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import { Notice, ShareDialog, type ShareEntry, type SharePerson } from '@ismou-workspace/ui';
import { useTranslator } from '@ismou-workspace/web-kit';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { EXTRA_LEVEL, type Level, type Shared, sharedPeople } from './shared-people.ts';

export interface EntityShareDialogProps {
  open: boolean;
  onClose: () => void;
  /** "Share “Work”". */
  title: string;
  /** Who will see what: "This shares everything in the folder…". */
  text: string;
  /** One thing, or several of a type. */
  targets: readonly EntityTarget[];
  /** A level that is a share of another type, first in the list: "Busy times only". */
  extraLevel?: {
    label: string;
    hint: string;
    /** The thing of the other type standing for a target. */
    targetOf: (target: EntityTarget) => EntityTarget;
  };
  /** Once the signed-in account left: it no longer reaches the things. */
  onLeft?: () => void;
}

/**
 * The share dialog of any entities, whatever their type and provider: who reaches them and with
 * which level, kept by the core. Every change applies at once; an account shares only what it
 * holds, and anyone may leave.
 */
export function EntityShareDialog({ open, ...props }: EntityShareDialogProps) {
  // Mounted while open, so the search starts blank every time.
  return open && props.targets.length > 0 ? <ShareBody {...props} /> : null;
}

const sharingKey = (target: EntityTarget) =>
  entityQueryKeys.sharing(target.type, entityKey(target));

function toPerson(account: Account): SharePerson {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    ...(account.avatar.kind === 'file'
      ? { photo: account.avatar.url }
      : { seed: account.avatar.seed }),
  };
}

/** Who the deleted owner of a thing was: no account left to name. */
const DELETED_OWNER = 'deleted-owner';

function ShareBody({
  onClose,
  title,
  text,
  targets,
  extraLevel,
  onLeft,
}: Omit<EntityShareDialogProps, 'open'>) {
  const session = useAppSession();
  const queryClient = useQueryClient();
  const types = useEntityTypes();
  const translator = useTranslator();
  const locale = useLocale();
  const messages = useSharedMessages();
  const t = messages.platform.share;
  const words = messages.ui.shareDialog;
  const [search, setSearch] = useState('');
  const directory = useDirectorySearch(search);
  const suggestions = useDirectorySuggestions();

  const extras = extraLevel ? targets.map(extraLevel.targetOf) : [];
  const queries = useQueries({
    queries: [...targets, ...extras].map((target) => ({
      queryKey: sharingKey(target),
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchEntitySharing(target, signal),
    })),
  });

  const definitionOf = (target: EntityTarget) => types?.get(target.type);
  const things: Shared[] = [];
  targets.forEach((target, index) => {
    const definition = definitionOf(target);
    const sharing = queries[index]?.data;
    const extra = queries[targets.length + index]?.data;
    if (definition && sharing && (!extraLevel || extra)) {
      things.push({ definition, sharing, extra });
    }
  });
  const loaded = things.length === targets.length;

  // What can be granted: what every thing lets this account grant.
  const mayShare = (target: EntityTarget, permissions: readonly string[]) =>
    permissions.includes(SHARE_PERMISSION) &&
    session.permissions.includes(typePermission(target.type, SHARE_PERMISSION));
  // Weakest first; the things are of one type.
  const type = things[0]?.definition;
  const levels = type ? shareLevelsOf(type) : [];
  const own = loaded
    ? levels.filter((level) =>
        things.every(({ definition, sharing }) =>
          grantableLevels(definition, sharing.permissions).includes(level),
        ),
      )
    : [];
  const extraType = extras[0] && definitionOf(extras[0]);
  const extraOwn = extraType && shareLevelsOf(extraType)[0];
  const extraGrantable =
    loaded &&
    extras.length > 0 &&
    extras.every((target, index) => {
      const definition = definitionOf(target);
      const held = things[index]?.extra?.permissions ?? [];
      return (
        definition !== undefined &&
        extraOwn !== undefined &&
        mayShare(target, held) &&
        grantableLevels(definition, held).includes(extraOwn)
      );
    });
  const manages =
    loaded &&
    targets.every((target, index) => mayShare(target, things[index]?.sharing.permissions ?? []));
  const offered: Level[] = [...(extraGrantable ? [EXTRA_LEVEL] : []), ...own];
  const canShare = manages && offered.length > 0;
  const limited = canShare && own.length < levels.length;

  /** The words of a level: the type's own when it declares levels, the platform's otherwise. */
  const wordsOf = (level: Level): { label: string; description: string } => {
    if (level === EXTRA_LEVEL) {
      return { label: extraLevel?.label ?? level, description: extraLevel?.hint ?? '' };
    }
    const declared = type?.messages[locale]?.levels?.[level] ?? type?.messages.en?.levels?.[level];
    if (declared) return { label: declared.name, description: declared.hint ?? '' };
    const computed = level === 'reader' || level === 'writer' || level === 'manager';
    const known = computed ? level : 'custom';
    return {
      label: translator.shareLevelLabel(known),
      description: translator.shareLevelDescription(known),
    };
  };

  /** One account's level on every thing; `null` takes its access away. */
  const change = useMutation({
    mutationFn: async ({ accountId, level }: { accountId: string; level: Level | null }) => {
      for (const [index, target] of targets.entries()) {
        const thing = things[index];
        if (!thing) continue;
        const other = extras[index];
        const has = (list: Shared['extra']) =>
          list?.shares.some((entry) => entry.account.id === accountId);
        // The new share first, then the old one of the other type goes.
        if (level === EXTRA_LEVEL) {
          if (!other || !extraType || extraOwn === undefined) continue;
          await updateEntityShare(other, accountId, {
            permissions: levelPermissions(extraType, extraOwn),
          });
          if (has(thing.sharing)) await deleteEntityShare(target, accountId);
          continue;
        }
        if (level !== null) {
          await updateEntityShare(target, accountId, {
            permissions: levelPermissions(thing.definition, level),
          });
        } else if (has(thing.sharing)) {
          await deleteEntityShare(target, accountId);
        }
        if (other && has(thing.extra)) await deleteEntityShare(other, accountId);
      }
    },
    onSettled: () =>
      Promise.all([
        ...[...targets, ...extras].map((target) =>
          queryClient.invalidateQueries({ queryKey: sharingKey(target) }),
        ),
        queryClient.invalidateQueries({ queryKey: entityQueryKeys.allGivenShares }),
      ]),
  });
  const set = (accountId: string, level: Level) => change.mutate({ accountId, level });
  const remove = (accountId: string) => change.mutate({ accountId, level: null });

  /** The name of what a person reaches the thing through; `null` when it can't be said. */
  const holderName = (holder: Entity | null): string | null => {
    const definition = holder && types?.get(holder.type);
    return (definition && entityTitleOf(definition, holder.data)) || null;
  };
  const owner = things[0]?.sharing.owner;
  const entries: ShareEntry<Level>[] | undefined = loaded
    ? [
        {
          person: owner
            ? toPerson(owner)
            : { id: DELETED_OWNER, name: t.ownerGone, email: t.ownerGoneHint },
          level: 'owner' as const,
        },
        ...sharedPeople(things).map(({ account, level, inherited }) => ({
          person: toPerson(account),
          level,
          ...(inherited && { inheritedFrom: holderName(inherited.entity) }),
        })),
      ]
    : undefined;

  const loadError = queries.find((query) => query.error)?.error;
  const failures = [
    loadError && {
      title: words.loadFailed,
      message: t.loadFailedHint,
      action: {
        label: messages.common.retry,
        onAct: () => void Promise.all(queries.map((query) => query.refetch())),
      },
    },
    directory.error && { title: words.searchFailed, message: directory.error.message },
    change.error && { title: words.saveFailed, message: change.error.message },
  ].filter((failure) => !!failure);

  return (
    <ShareDialog<Level>
      open
      onClose={onClose}
      title={title}
      description={
        <>
          {text}
          {loaded && !canShare && <span className="mt-2 block">{t.managersOnly}</span>}
          {limited && <span className="mt-2 block">{t.limit}</span>}
        </>
      }
      you={session.account.id}
      entries={entries}
      levels={offered.map((level) => ({ value: level, ...wordsOf(level) }))}
      levelLabel={(level) => wordsOf(level).label}
      canManage={canShare}
      busy={change.isPending}
      error={failures.map((failure) => (
        <Notice
          key={failure.title}
          tone="danger"
          title={failure.title}
          small
          {...('action' in failure && { action: failure.action })}
        >
          {failure.message}
        </Notice>
      ))}
      search={search}
      onSearchChange={setSearch}
      results={(search.trim() ? directory.accounts : suggestions)?.map(toPerson)}
      onAdd={(person, level) =>
        change.mutate({ accountId: person.id, level }, { onSuccess: () => setSearch('') })
      }
      onChangeLevel={set}
      onRemove={remove}
      onLeave={() =>
        change.mutate(
          { accountId: session.account.id, level: null },
          {
            onSuccess: () => {
              onClose();
              onLeft?.();
            },
          },
        )
      }
    />
  );
}
