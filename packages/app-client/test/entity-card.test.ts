import type { EntityTypeDefinition } from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import { relayed } from '../src/entities/entities.api.ts';
import { entityCard, pictureUrl } from '../src/entities/entity-card.ts';
import { entity } from './support/entities.tsx';

describe('entity cards', () => {
  it('reach the core’s pictures through the relay, and leave other addresses', () => {
    const definition: Pick<EntityTypeDefinition, 'id' | 'messages' | 'titleFields' | 'view'> = {
      id: 'drive.item',
      titleFields: ['name'],
      view: { shape: 'file', preview: { operation: 'preview' } },
      messages: {
        en: {
          name: 'Item',
          plural: 'Items',
          permissions: {},
          operations: {},
          texts: {},
          fields: {},
          kinds: {},
          actions: {},
          tools: {},
        },
      },
    };

    const card = entityCard(definition as EntityTypeDefinition, entity('a'), 'en');

    expect(card).toMatchObject({
      preview: relayed('/api/entities/drive.item/drive/ada/a/operations/preview'),
    });
    expect(pictureUrl('https://example.test/a.png')).toBe('https://example.test/a.png');
  });
});
