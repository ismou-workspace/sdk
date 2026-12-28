import { z } from 'zod';
import { defineEntityType } from '../../src/entity-types.ts';

const messages = {
  name: 'Note',
  plural: 'Notes',
  permissions: {
    read: { label: 'View notes', description: '' },
    comment: { label: 'Comment on notes', description: '' },
    write: { label: 'Edit notes', description: '' },
    share: { label: 'Share notes', description: '' },
  },
  operations: {},
};

/** A type of the tests: notes, with a permission between reading and writing. */
export const noteType = defineEntityType({
  id: 'notes.note',
  version: 1,
  parent: null,
  titleFields: ['text'],
  data: z.object({ text: z.string() }),
  permissions: { read: null, comment: 'read', write: 'comment', share: 'write' },
  operations: { list: 'read', read: 'read', create: 'write', update: 'write', comment: 'comment' },
  messages: { en: messages },
});
