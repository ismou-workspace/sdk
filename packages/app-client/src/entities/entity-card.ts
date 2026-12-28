import {
  type Entity,
  type EntityCard,
  type EntityTypeDefinition,
  type ProviderSummary,
  resolveView,
} from '@ismou-workspace/contracts';
import { relayed } from './entities.api.ts';

/** A core path of a card, as this client reaches it: through the relay, or as it is in the core. */
export function pictureUrl(path: string): string {
  return path.startsWith('/api/') ? relayed(path) : path;
}

/** `resolveView`, its pictures at this client's address of the core. */
export function entityCard(
  definition: EntityTypeDefinition,
  entity: Entity,
  locale: string,
  provider?: ProviderSummary,
): EntityCard {
  const card = resolveView(definition, entity, locale, provider);
  switch (card.shape) {
    case 'record':
      return { ...card, image: card.image && pictureUrl(card.image) };
    case 'person':
      return { ...card, photo: card.photo && pictureUrl(card.photo) };
    case 'file':
      return { ...card, preview: card.preview && pictureUrl(card.preview) };
    default:
      return card;
  }
}
