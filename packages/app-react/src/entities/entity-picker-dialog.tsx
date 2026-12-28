import {
  type EntityTarget,
  entityCard,
  entityKey,
  entityTarget,
  listEntities,
  sourcesOf,
  useEntityTypes,
} from '@ismou-workspace/app-client';
import {
  type Entity,
  entityTitleOf,
  isOwnProvider,
  type ProviderSummary,
} from '@ismou-workspace/contracts';
import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import {
  Button,
  Dialog,
  Display,
  EntityCard,
  Field,
  Notice,
  PickCircle,
  Source,
  Spinner,
} from '@ismou-workspace/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useDebounce } from 'use-debounce';
import { z } from 'zod';
import { inSource, useSourceItems } from '../source-filter.tsx';

/** How long the search waits for the typing to pause. */
export const ENTITY_PICKER_DEBOUNCE_MS = 200;

/** The most rows the picker lists: a search narrows them. */
export const ENTITY_PICKER_MAX_RESULTS = 50;

/** An entity picked: how to reach it, its title and who provides it. */
export interface PickedEntity extends EntityTarget {
  title: string;
  provider: Pick<ProviderSummary, 'id' | 'name'>;
}

export interface EntityPickerDialogProps {
  open: boolean;
  onClose: () => void;
  /** "Add events". */
  title: string;
  /** A sentence about what picking does, above the search. */
  text?: string;
  /** The types picked from. */
  types: readonly string[];
  /** Which entities are offered. */
  filter?: (entity: Entity) => boolean;
  /** Several at once; one pick answers otherwise. */
  multiple?: boolean;
  /** Offers to show one source only. */
  sources?: boolean;
  /** A line of text written with the pick. */
  note?: { label: string };
  /** What was picked, and the note (empty without one); the dialog then closes. */
  onPick: (entities: PickedEntity[], note: string) => void;
}

/**
 * Picks entities the account reaches, of some types, from every provider: a search through the
 * relay, a card each.
 */
export function EntityPickerDialog({ open, ...props }: EntityPickerDialogProps) {
  // Mounted while open, so the search and the picks start blank every time.
  return open ? <PickerBody {...props} /> : null;
}

const DataSchema = z.unknown();

function PickerBody({
  onClose,
  title,
  text,
  types,
  filter,
  multiple = false,
  sources: filtered = false,
  note,
  onPick,
}: Omit<EntityPickerDialogProps, 'open'>) {
  const messages = useSharedMessages();
  const t = messages.platform.entityPicker;
  const locale = useLocale();
  const definitions = useEntityTypes();
  const [search, setSearch] = useState('');
  const [query] = useDebounce(search.trim(), ENTITY_PICKER_DEBOUNCE_MS);
  const [picked, setPicked] = useState<ReadonlyMap<string, PickedEntity>>(new Map());
  const [written, setWritten] = useState('');
  const [source, setSource] = useState('all');

  const options = query ? { params: { search: query } } : {};
  // One query for every type, so the previous answer stays while the next one comes.
  const lists = useQuery({
    queryKey: ['entities', 'picker', types, options] as const,
    queryFn: ({ signal }) =>
      Promise.all(types.map((type) => listEntities(type, DataSchema, options, signal))),
    placeholderData: keepPreviousData,
  });
  const answers = lists.data ?? [];

  const all = answers.flatMap((list, index) =>
    list.providers.map((provider) => ({ type: types[index] as string, provider })),
  );
  const providerOf = (entity: Entity) =>
    all.find(({ type, provider }) => type === entity.type && provider.id === entity.providerId)
      ?.provider;
  const byKey = new Map(
    all.flatMap(({ provider }) => sourcesOf([provider]).map((one) => [one.key, one])),
  );
  // A type's own app is at home: `drive` for `drive.item`.
  const home = new Set(types.map((type) => type.split('.')[0]));
  const isHome = (providerId: string) => home.has(providerId);
  const known = [...byKey.values()];
  const sourceItems = useSourceItems(filtered ? known : [], isHome, source, setSource);

  const waiting = !definitions || lists.isPending;
  const entities = answers
    .flatMap((list) => list.entities)
    .filter((entity) => inSource(entity, source, known, isHome) && (filter?.(entity) ?? true))
    .slice(0, ENTITY_PICKER_MAX_RESULTS);
  const titleOf = (entity: Entity) => {
    const definition = definitions?.get(entity.type);
    return (definition && entityTitleOf(definition, entity.data)) || t.untitled;
  };
  const toPicked = (entity: Entity): PickedEntity => ({
    ...entityTarget(entity),
    title: titleOf(entity),
    provider: { id: entity.providerId, name: providerOf(entity)?.name ?? entity.providerId },
  });
  const answer = (chosen: PickedEntity[]) => {
    onPick(chosen, written.trim());
    onClose();
  };
  // One pick answers at once, unless there is a note to write first.
  const immediate = !multiple && !note;
  const toggle = (entity: Entity) => {
    if (immediate) return answer([toPicked(entity)]);
    const key = JSON.stringify([entity.type, entityKey(entity)]);
    const next = new Map(multiple ? picked : []);
    if (picked.has(key)) next.delete(key);
    else next.set(key, toPicked(entity));
    setPicked(next);
  };

  const silent = [
    ...new Set(
      all
        .filter(({ provider }) => isOwnProvider(provider) && !provider.available)
        .map(({ provider }) => provider.name),
    ),
  ];
  const failed = lists.isError;

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={title}
      actions={
        <>
          <Button onClick={onClose}>{messages.common.cancel}</Button>
          {!immediate && (
            <Button
              variant="ink"
              disabled={picked.size === 0}
              onClick={() => answer([...picked.values()])}
            >
              {picked.size > 1 ? t.addCount(picked.size) : t.add}
            </Button>
          )}
        </>
      }
    >
      {text && <p className="text-grey">{text}</p>}
      <div className="flex items-end gap-2">
        <Field
          label={t.search}
          search
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onClear={() => setSearch('')}
          autoComplete="off"
          className="min-w-0 flex-1"
        />
        {sourceItems.length > 0 && <Display items={sourceItems} active={source !== 'all'} />}
      </div>
      {failed && <Notice tone="danger" title={t.failed} small />}
      {silent.length > 0 && (
        <Notice tone="warning" title={t.unavailable(silent.join(', '), silent.length)} small />
      )}
      {waiting && !failed ? (
        <Spinner className="mx-auto my-6" label={messages.common.loading} />
      ) : entities.length === 0 ? (
        !failed && <p className="py-6 text-center text-grey">{query ? t.noResults : t.empty}</p>
      ) : (
        <ul
          aria-label={title}
          aria-busy={search.trim() !== query || undefined}
          className="grid max-h-80 gap-2 overflow-y-auto p-1"
        >
          {entities.map((entity) => {
            const definition = definitions?.get(entity.type);
            if (!definition) return null;
            const key = JSON.stringify([entity.type, entityKey(entity)]);
            return (
              <li key={key} className="flex items-center gap-2">
                {!immediate && (
                  <PickCircle
                    checked={picked.has(key)}
                    label={messages.common.select(titleOf(entity))}
                    onClick={() => toggle(entity)}
                  />
                )}
                <EntityCard
                  card={entityCard(definition, entity, locale, providerOf(entity))}
                  onOpen={() => toggle(entity)}
                  className="min-w-0 flex-1"
                />
                {/* What lives elsewhere bears a mark. */}
                {!isHome(entity.providerId) && (
                  <Source icon="cloud" label={providerOf(entity)?.name ?? entity.providerId} />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {note && (
        <Field
          label={note.label}
          value={written}
          onChange={(event) => setWritten(event.target.value)}
        />
      )}
    </Dialog>
  );
}
