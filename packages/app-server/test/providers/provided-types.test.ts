import { describe, expect, it } from 'vitest';
import { type Providers, providedTypes } from '../../src/providers/provider.routes.ts';
import { folderType, noteType } from '../support/note-types.ts';

const read = async () => Promise.reject(new Error('unused'));
const list = async () => [];

describe('providedTypes', () => {
  it('lists the required operations, the writes and the own operations a provider implements', () => {
    const providers: Providers = {
      'notes.folder': { list, read },
      'notes.note': {
        list,
        read,
        create: read,
        delete: async () => {},
        operations: { archive: async () => new Response() },
      },
    };

    expect(providedTypes([folderType, noteType], providers)).toEqual({
      'notes.folder': { operations: ['list', 'read'], tools: [] },
      'notes.note': {
        operations: ['list', 'read', 'create', 'delete', 'archive'],
        tools: [],
      },
    });
  });

  it('refuses a type the manifest does not declare', () => {
    expect(() => providedTypes([folderType], { 'notes.note': { list, read } })).toThrow(
      'Declare the type "notes.note"',
    );
  });

  it('refuses a type provided without its parent', () => {
    expect(() => providedTypes([folderType, noteType], { 'notes.note': { list, read } })).toThrow(
      'Provide "notes.folder" too',
    );
  });
});
