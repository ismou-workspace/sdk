import { describe, expect, it } from 'vitest';
import {
  closePermissions,
  EntityTypeDefinitionSchema,
  entityFileOf,
  entityTitleOf,
  entityTypeProblems,
  expandPermissions,
  grantableLevels,
  levelPermissions,
  operationPermission,
  shareLevelOf,
  shareLevelsOf,
} from '../src/entity-types.ts';
import { noteType } from './support/note-type.ts';

describe('entity type definitions', () => {
  it('accept a permission tree rooted at read', () => {
    expect(entityTypeProblems(noteType)).toEqual([]);
    expect(operationPermission(noteType, 'comment')).toBe('comment');
    expect(operationPermission(noteType, 'delete')).toBeUndefined();
  });

  it.each([
    ['no share', { permissions: { read: null, write: 'read' } }],
    ['a second root', { permissions: { read: null, share: null } }],
    ['a cycle', { permissions: { read: null, a: 'b', b: 'a', share: 'read' } }],
    ['an unknown base', { permissions: { read: null, share: 'write' } }],
    ['a list on write', { operations: { list: 'write', read: 'read' } }],
    ['an operation on nothing', { operations: { list: 'read', read: 'read', x: 'nope' } }],
    [
      'an operation on an inherited name',
      { operations: { list: 'read', read: 'read', x: 'constructor' } },
    ],
    ['a base of an inherited name', { permissions: { read: null, share: 'constructor' } }],
  ])('refuse %s', (_, change) => {
    expect(EntityTypeDefinitionSchema.safeParse({ ...noteType, ...change }).success).toBe(false);
  });

  it('complete permissions with what they build on', () => {
    expect(closePermissions(noteType, ['write'])).toEqual(['read', 'comment', 'write']);
    expect(closePermissions(noteType, ['unknown'])).toEqual([]);
  });
});

describe('share levels', () => {
  it('derive from the type', () => {
    expect(levelPermissions(noteType, 'reader')).toEqual(['read']);
    expect(levelPermissions(noteType, 'writer')).toEqual(['read', 'comment', 'write']);
    expect(levelPermissions(noteType, 'manager')).toEqual(['read', 'comment', 'write', 'share']);
  });

  it('name a set of permissions, or call it custom', () => {
    expect(shareLevelOf(noteType, ['read'])).toBe('reader');
    expect(shareLevelOf(noteType, ['write'])).toBe('writer');
    expect(shareLevelOf(noteType, ['share'])).toBe('manager');
    expect(shareLevelOf(noteType, ['comment'])).toBe('custom');
  });

  it('are offered up to what one holds', () => {
    expect(grantableLevels(noteType, ['read', 'comment', 'write'])).toEqual(['reader', 'writer']);
  });
});

describe('share levels of a type’s own', () => {
  const words = {
    ...noteType.messages.en,
    levels: { viewer: { name: 'Viewer' }, commenter: { name: 'Commenter', hint: 'Says things' } },
  };
  const typed = {
    ...noteType,
    levels: [
      { id: 'viewer', permissions: ['read'] },
      { id: 'commenter', permissions: ['read', 'comment'] },
    ],
    messages: { en: words },
  };

  it('replace the computed ones', () => {
    expect(EntityTypeDefinitionSchema.safeParse(typed).success).toBe(true);
    expect(shareLevelsOf(typed)).toEqual(['viewer', 'commenter']);
    expect(levelPermissions(typed, 'commenter')).toEqual(['read', 'comment']);
    expect(levelPermissions(typed, 'writer')).toEqual([]);
    expect(shareLevelOf(typed, ['comment'])).toBe('commenter');
    expect(shareLevelOf(typed, ['write'])).toBe('custom');
    expect(grantableLevels(typed, ['read'])).toEqual(['viewer']);
  });

  it.each([
    ['an unknown permission', ['read', 'nope']],
    ['a set that is not closed', ['read', 'write']],
    ['no read', ['comment']],
  ])('refuse %s', (_, permissions) => {
    const levels = [typed.levels[0], { id: 'commenter', permissions }];
    expect(EntityTypeDefinitionSchema.safeParse({ ...typed, levels }).success).toBe(false);
  });

  it('want words for every level', () => {
    expect(entityTypeProblems({ ...typed, messages: noteType.messages })).toEqual([
      'The en messages lack the level `viewer`.',
      'The en messages lack the level `commenter`.',
    ]);
  });
});

describe('entities that are files', () => {
  const file = {
    operation: 'comment',
    nameField: 'text',
    contentTypeField: 'type',
    sizeField: 'size',
  };

  it('name an operation of the type', () => {
    expect(entityTypeProblems({ ...noteType, file })).toEqual([]);
    expect(entityTypeProblems({ ...noteType, file: { ...file, operation: 'content' } })).toEqual([
      'Its files are read by `content`, which is not an operation.',
    ]);
    expect(EntityTypeDefinitionSchema.safeParse({ ...noteType, file }).success).toBe(true);
  });

  it('are files only when their content type is a string', () => {
    const typed = { ...noteType, file };
    expect(entityFileOf(typed, { text: 'Plan.pdf', type: 'application/pdf', size: 120 })).toEqual({
      name: 'Plan.pdf',
      contentType: 'application/pdf',
      size: 120,
    });
    expect(entityFileOf(typed, { text: 'Folder', type: null, size: null })).toBeUndefined();
    expect(entityFileOf(noteType, { text: 'Plan.pdf', type: 'application/pdf' })).toBeUndefined();
  });
});

describe('entity titles', () => {
  it('join the title fields holding text', () => {
    const person = { ...noteType, titleFields: ['first', 'last'] };
    expect(entityTitleOf(person, { first: 'Ada', last: 'Lovelace' })).toBe('Ada Lovelace');
    expect(entityTitleOf(person, { first: 'Ada', last: 3 })).toBe('Ada');
    expect(entityTitleOf(person, null)).toBe('');
  });
});

describe('expandPermissions', () => {
  const types: { id: string; permissions: Record<string, string | null> }[] = [
    { id: 'calendar.event', permissions: { read: null, write: 'read', share: 'read' } },
    { id: 'notes.note', permissions: { read: null, comment: 'read', share: 'read' } },
  ];

  it('expands `*:<name>` over the types declaring it, in their order', () => {
    expect(expandPermissions(['account:read', '*:read', '*:comment'], types)).toEqual([
      'account:read',
      'calendar.event:read',
      'notes.note:read',
      'notes.note:comment',
    ]);
  });

  it('keeps concrete permissions, once, and expands to nothing without types', () => {
    expect(expandPermissions(['calendar.event:read', '*:read'], types)).toEqual([
      'calendar.event:read',
      'notes.note:read',
    ]);
    expect(expandPermissions(['*:write'], [])).toEqual([]);
  });
});
