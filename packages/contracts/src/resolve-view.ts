import { CORE_API_PATHS } from './core-api.ts';
import { ENTITY_PARAMS, type Entity, formatPointer, type ProviderSummary } from './entities.ts';
import { type EntityTypeDefinition, entityTitleOf, entityTypeMessages } from './entity-types.ts';
import { type EntityCard, fillView } from './entity-view.ts';
import { fillPath } from './route-path.ts';

type Definition = Pick<EntityTypeDefinition, 'id' | 'messages' | 'titleFields' | 'view' | 'tools'>;

/**
 * An entity as it shows: its type's view filled in, or its title and its type's name. `provider`
 * gives the mark of what a source keeps.
 */
export function resolveView(
  definition: Definition,
  entity: Pick<Entity, 'type' | 'providerId' | 'ownerId' | 'id' | 'updatedAt' | 'access' | 'data'>,
  locale: string,
  provider?: Pick<ProviderSummary, 'id' | 'name' | 'iconUrl' | 'external'>,
): EntityCard {
  const messages = entityTypeMessages(definition, locale);
  return fillView(definition.view, entity.data, {
    type: definition.id,
    typeLabel: messages.name,
    source: provider?.external
      ? { id: provider.id, icon: provider.iconUrl, name: provider.name }
      : undefined,
    texts: messages.texts,
    title: entityTitleOf(definition, entity.data),
    locale,
    pictureUrl: (operation) => {
      const path = fillPath(CORE_API_PATHS.entityOperation, {
        type: entity.type,
        providerId: entity.providerId,
        ownerId: entity.ownerId,
        entityId: entity.id,
        operation,
      });
      const query = new URLSearchParams();
      if (entity.access.via) query.set(ENTITY_PARAMS.via, formatPointer(entity.access.via));
      // Changes with the entity, so no cache shows an older picture.
      if (entity.updatedAt) query.set('v', entity.updatedAt);
      return query.size > 0 ? `${path}?${query}` : path;
    },
  });
}

/**
 * What a tool is about to do, from its input; `undefined`: show the target's own card. `title`: the
 * target's, for a preview that names none.
 */
export function resolveToolPreview(
  definition: Definition,
  tool: string,
  input: unknown,
  locale: string,
  title = '',
): EntityCard | undefined {
  const preview = definition.tools[tool]?.preview;
  if (!preview) return undefined;
  const messages = entityTypeMessages(definition, locale);
  return fillView(preview, input, {
    type: definition.id,
    typeLabel: messages.name,
    texts: messages.texts,
    title,
    locale,
    pictureUrl: () => undefined,
  });
}
