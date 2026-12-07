import {
  type Entity,
  type EntityTypeDefinition,
  entityFileOf,
  entityTitleOf,
  type ProviderSummary,
} from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import {
  AppLogo,
  ErrorAlert,
  FileTypeIcon,
  IconImage,
  InlineNote,
  PickerDialog,
  type PickerOption,
  SourceBadge,
} from '@ismou-workspace/ui';
import { WarningCircleIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useDebounce } from 'use-debounce';
import { z } from 'zod';
import type { EntityTarget } from './entities.api.ts';
import {
  entityKey,
  entityTarget,
  useEntities,
  useEntityKinds,
  useEntityTypes,
} from './use-entities.ts';

/** How long the search waits for the typing to pause. */
export const ENTITY_PICKER_DEBOUNCE_MS = 250;

/** The most rows the picker lists: a search narrows them. */
export const ENTITY_PICKER_MAX_RESULTS = 50;

/** An entity picked: how to reach it, its title and who provides it. */
export interface PickedEntity extends EntityTarget {
  title: string;
  provider: Pick<ProviderSummary, 'id' | 'name'>;
}

export interface EntityPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The type picked from. */
  type: string;
  /** E.g. "Add events". */
  title: string;
  /** Answers the entities picked; the dialog then closes. */
  onPick: (entities: PickedEntity[]) => void;
  /** At most this many. */
  max?: number;
  /** The kind of an entity, for its icon, when the app knows how the type tells it. */
  kindOf?: (entity: Entity) => string | undefined;
}

const DataSchema = z.unknown();

/**
 * Picks entities of one type the account reaches, from every provider: a search through the
 * relay, rows with their title, icon and provider, several picked at once.
 */
export function EntityPickerDialog({ open, onOpenChange, ...props }: EntityPickerDialogProps) {
  // Mounted while open, so the search and the picks start blank every time.
  if (!open) return null;
  return <PickerBody onOpenChange={onOpenChange} {...props} />;
}

function PickerBody({
  onOpenChange,
  type,
  title,
  onPick,
  max,
  kindOf,
}: Omit<EntityPickerDialogProps, 'open'>) {
  const messages = useSharedMessages();
  const t = messages.platform.entityPicker;
  const definition = useEntityTypes()?.get(type);
  const kinds = useEntityKinds(type);
  const [search, setSearch] = useState('');
  const [query] = useDebounce(search.trim(), ENTITY_PICKER_DEBOUNCE_MS);
  const [picked, setPicked] = useState<ReadonlyMap<string, PickedEntity>>(new Map());

  const list = useEntities(type, DataSchema, query ? { params: { search: query } } : {}, {
    keepPrevious: true,
  });
  const providers = new Map(list.data?.providers.map((provider) => [provider.id, provider]));
  const several = providers.size > 1;
  const entities = list.data?.entities.slice(0, ENTITY_PICKER_MAX_RESULTS);
  const titleOf = (entity: Entity) =>
    (definition && entityTitleOf(definition, entity.data)) || t.untitled;

  const options: PickerOption[] | undefined = entities?.map((entity) => {
    const provider = providers.get(entity.providerId);
    return {
      id: entityKey(entity),
      title: titleOf(entity),
      media: (
        <EntityIcon
          entity={entity}
          definition={definition}
          kindIconUrl={kindIconUrl(kinds, entity, kindOf)}
          provider={provider}
        />
      ),
      badge: several && provider && (
        <SourceBadge label={provider.name} iconUrl={provider.iconUrl} />
      ),
    };
  });

  const unavailable = list.data?.providers.filter((provider) => !provider.available) ?? [];
  const notice = list.isError ? (
    <ErrorAlert title={t.failed} error={list.error} />
  ) : unavailable.length > 0 ? (
    <InlineNote icon={<WarningCircleIcon />}>
      {t.unavailable(unavailable.map((provider) => provider.name).join(', '), unavailable.length)}
    </InlineNote>
  ) : undefined;

  return (
    <PickerDialog
      open
      onOpenChange={onOpenChange}
      title={title}
      search={search}
      onSearchChange={setSearch}
      searchLabel={t.search}
      options={list.isError ? [] : options}
      refreshing={list.isPlaceholderData || search.trim() !== query}
      selected={new Set(picked.keys())}
      onSelectedChange={(id, selected) => {
        const next = new Map(picked);
        const entity = entities?.find((candidate) => entityKey(candidate) === id);
        if (selected && entity) {
          next.set(id, {
            ...entityTarget(entity),
            title: titleOf(entity),
            provider: {
              id: entity.providerId,
              name: providers.get(entity.providerId)?.name ?? entity.providerId,
            },
          });
        } else next.delete(id);
        setPicked(next);
      }}
      max={max}
      emptyText={query ? t.noResults : t.empty}
      notice={notice}
      confirmLabel={picked.size > 0 ? t.addCount(picked.size) : t.add}
      onConfirm={() => {
        onPick([...picked.values()]);
        onOpenChange(false);
      }}
    />
  );
}

function kindIconUrl(
  kinds: ReturnType<typeof useEntityKinds>,
  entity: Entity,
  kindOf: EntityPickerDialogProps['kindOf'],
): string | undefined {
  const kind = kindOf?.(entity);
  return kind ? kinds.find((candidate) => candidate.kind === kind)?.iconUrl : undefined;
}

/** A file's icon, its kind's, or its provider's. */
function EntityIcon({
  entity,
  definition,
  kindIconUrl,
  provider,
}: {
  entity: Entity;
  definition: EntityTypeDefinition | undefined;
  kindIconUrl: string | undefined;
  provider: ProviderSummary | undefined;
}) {
  const file = definition && entityFileOf(definition, entity.data);
  if (file) {
    return (
      <FileTypeIcon
        kind="file"
        size="sm"
        contentType={file.contentType}
        name={file.name}
        iconUrl={kindIconUrl}
      />
    );
  }
  if (kindIconUrl) return <IconImage src={kindIconUrl} />;
  return <AppLogo src={provider?.iconUrl} name={provider?.name ?? entity.providerId} size="xs" />;
}
