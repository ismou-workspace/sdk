import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { defineEntityType, type EntityTypeDeclaration } from '../src/entity-types.ts';
import {
  type EntityView,
  EntityViewSchema,
  fillView,
  schemaHasField,
  type ViewContext,
  viewProblems,
} from '../src/entity-view.ts';
import { resolveToolPreview, resolveView } from '../src/resolve-view.ts';

const context: ViewContext = {
  type: 'mail.email',
  typeLabel: 'Email',
  texts: { 'no-subject': 'No subject', size: 'Size', day: 'Day' },
  title: 'The entity’s title',
  locale: 'en',
  pictureUrl: (operation) => `/api/${operation}`,
};

const base = { type: 'mail.email', typeLabel: 'Email' };

describe('fillView', () => {
  it('shows an entity without a view by its title', () => {
    expect(fillView(undefined, {}, context)).toEqual({
      ...base,
      shape: 'plain',
      title: context.title,
    });
  });

  it('fills every slot of a record, its facts written in the locale', () => {
    const card = fillView(
      {
        shape: 'record',
        title: { field: 'title' },
        subtitle: { field: 'owner.name' },
        icon: 'file',
        image: { operation: 'thumbnail' },
        tint: { field: 'color' },
        status: { field: 'state' },
        facts: [
          { label: 'size', value: { field: 'size' }, format: 'bytes' },
          { label: 'day', value: { field: 'days.0' }, format: 'date' },
          { label: 'day', value: { field: 'missing' } },
        ],
      },
      {
        title: 'Report',
        owner: { name: 'Ada' },
        color: 'mint',
        state: 'Draft',
        size: 2_400_000,
        days: ['2026-03-05'],
      },
      context,
    );
    expect(card).toEqual({
      ...base,
      shape: 'record',
      title: 'Report',
      subtitle: 'Ada',
      icon: 'file',
      image: '/api/thumbnail',
      tint: 'mint',
      status: { tone: 'neutral', label: 'Draft' },
      facts: [
        { label: 'Size', value: '2.4 MB' },
        { label: 'Day', value: 'Mar 5, 2026' },
      ],
    });
  });

  it('fills an event, a message, a person, a file and a note', () => {
    const data = {
      title: 'Dentist',
      from: { name: 'Grace' },
      start: '2026-03-05T10:00:00Z',
      end: '2026-03-05T11:00:00Z',
      allDay: false,
      zone: 'Europe/Paris',
      place: 'Lyon',
      excerpt: 'Hello',
      unread: true,
      files: [{ name: 'a.pdf' }],
      email: 'grace@example.com',
      phone: '0102',
      type: 'text/plain',
      size: 12,
      tint: 'coral',
      avatar: { kind: 'generated', seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f' },
    };
    const field = (name: string) => ({ field: name });
    const views: EntityView[] = [
      {
        shape: 'event',
        title: field('title'),
        start: field('start'),
        end: field('end'),
        allDay: field('allDay'),
        timeZone: field('zone'),
        place: field('place'),
        tint: field('tint'),
      },
      {
        shape: 'message',
        from: field('from.name'),
        subject: [field('subject'), { message: 'no-subject' }],
        excerpt: field('excerpt'),
        date: field('start'),
        unread: field('unread'),
        attachments: field('files'),
      },
      {
        shape: 'person',
        name: field('from.name'),
        photo: field('avatar'),
        email: field('email'),
        phone: field('phone'),
      },
      {
        shape: 'file',
        name: field('title'),
        contentType: field('type'),
        size: field('size'),
        preview: { operation: 'preview' },
      },
      { shape: 'note', title: field('title'), excerpt: field('excerpt'), tint: field('tint') },
    ];
    expect(views.map((view) => fillView(view, data, context))).toEqual([
      {
        ...base,
        shape: 'event',
        title: 'Dentist',
        start: data.start,
        end: data.end,
        allDay: false,
        timeZone: 'Europe/Paris',
        place: 'Lyon',
        tint: 'coral',
      },
      {
        ...base,
        shape: 'message',
        from: 'Grace',
        subject: 'No subject',
        excerpt: 'Hello',
        date: data.start,
        unread: true,
        attachments: [{ name: 'a.pdf' }],
      },
      {
        ...base,
        shape: 'person',
        name: 'Grace',
        seed: data.avatar.seed,
        email: data.email,
        phone: '0102',
      },
      {
        ...base,
        shape: 'file',
        name: 'Dentist',
        contentType: 'text/plain',
        size: 12,
        preview: '/api/preview',
      },
      { ...base, shape: 'note', title: 'Dentist', excerpt: 'Hello', tint: 'coral' },
    ]);
  });

  it('never throws on data that is missing or of another kind', () => {
    const view: EntityView = {
      shape: 'message',
      from: { field: 'from.name' },
      date: { field: 'date' },
      attachments: { field: 'files' },
    };
    expect(fillView(view, null, context)).toEqual({
      ...base,
      shape: 'message',
      from: '',
      subject: context.title,
      date: '',
      unread: false,
    });
    expect(fillView(view, { from: 'text', files: 3 }, context)).toMatchObject({ from: '' });
  });
});

describe('a message view naming its recipients', () => {
  it('takes a `to` slot, which must be a field of the schema', () => {
    const view = EntityViewSchema.parse({
      shape: 'message',
      from: { field: 'from' },
      to: { field: 'to' },
    });
    expect(view).toMatchObject({ to: { field: 'to' } });
    const options = { operations: [], texts: [], complete: false };
    const from = { type: 'string' };
    const withTo = {
      type: 'object',
      properties: { from, to: { type: 'array', items: { type: 'string' } } },
    };
    const withoutTo = { type: 'object', properties: { from } };
    expect(viewProblems(view, { ...options, schema: withTo })).toEqual([]);
    expect(viewProblems(view, { ...options, schema: withoutTo })).toEqual([
      'The view shows `to`, which the schema lacks.',
    ]);
  });
});

describe('schemaHasField', () => {
  it('follows objects, lists, unions and references', () => {
    const Person = z.object({ name: z.string() });
    const schema = z.toJSONSchema(
      z.object({ emails: z.array(z.object({ address: z.string() })), who: Person.nullable() }),
      { reused: 'ref' },
    );
    expect(schemaHasField(schema, 'emails.0.address')).toBe(true);
    expect(schemaHasField(schema, 'who.name')).toBe(true);
    expect(schemaHasField(schema, 'who.age')).toBe(false);
    expect(schemaHasField(schema, 'constructor')).toBe(false);
  });
});

const words = {
  name: 'Event',
  plural: 'Events',
  permissions: {
    read: { label: 'View', description: '' },
    write: { label: 'Edit', description: '' },
    share: { label: 'Share', description: '' },
  },
  operations: {},
};

const declaration = {
  id: 'calendar.event',
  version: 1,
  parent: 'calendar.calendar',
  titleFields: ['title'],
  data: z.object({ title: z.string(), start: z.string(), end: z.string(), note: z.string() }),
  permissions: { read: null, write: 'read', share: 'write' },
  operations: { list: 'read', read: 'read' },
  view: {
    shape: 'event',
    title: { field: 'title' },
    start: { field: 'start' },
    end: { field: 'end' },
  },
  tools: {
    schedule: {
      description: 'Add an event.',
      input: z.object({ title: z.string(), when: z.string().default('now') }),
      permission: 'write',
      target: 'parent',
      effect: 'change',
      preview: { shape: 'event', title: { field: 'title' }, start: { field: 'when' } },
    },
  },
  searchable: true,
  lostInMove: [{ field: 'note', message: 'note' }],
  listParams: z.object({ from: z.string().optional() }),
  messages: {
    en: {
      ...words,
      tools: { schedule: { name: 'Add events', done: 'Added “{title}”' } },
      texts: { note: 'The note is lost.' },
    },
  },
} satisfies EntityTypeDeclaration;

describe('a type with a view and tools', () => {
  const type = defineEntityType(declaration);

  it('carries what its tools and its list take as JSON Schema', () => {
    expect(type.tools.schedule?.input).toMatchObject({ type: 'object', required: ['title'] });
    expect(type.listParams).toMatchObject({
      type: 'object',
      properties: { from: { type: 'string' } },
    });
    expect(type).not.toHaveProperty('inputs');
  });

  it.each([
    [
      'a view without a required slot',
      { view: { shape: 'event', start: { field: 'start' } } },
      'A view of shape `event` fills `end`.',
    ],
    [
      'a field its schema lacks',
      { titleFields: ['name'] },
      'Its title reads `name`, which the schema lacks.',
    ],
    [
      'a text its messages lack',
      { lostInMove: [{ field: 'note', message: 'nothing' }] },
      'The en messages lack the text `nothing`.',
    ],
    [
      'a tool that takes a reserved field',
      {
        tools: {
          schedule: { ...declaration.tools.schedule, input: z.object({ ref: z.string() }) },
        },
      },
      "`schedule` can't take a field `ref`.",
    ],
    ['a tool acting in a parent it has none of', { parent: null }, 'acts in a parent'],
    ['a tool without words', { messages: { en: words } }, 'lack the tool `schedule`'],
  ])('refuses %s', (_, change, problem) => {
    expect(() => defineEntityType({ ...declaration, ...change } as EntityTypeDeclaration)).toThrow(
      problem,
    );
  });

  it('resolves an entity, with the mark of a source', () => {
    const entity = {
      type: type.id,
      providerId: 'google',
      ownerId: 'o',
      id: 'e',
      updatedAt: null,
      access: { permissions: ['read'], via: null },
      data: { title: 'Dentist', start: 's', end: 'e' },
    };
    const provider = { id: 'google', name: 'Google', iconUrl: 'https://g.test/i.svg' };
    expect(resolveView(type, entity, 'en', { ...provider, external: false })).not.toHaveProperty(
      'source',
    );
    expect(resolveView(type, entity, 'en', { ...provider, external: true })).toMatchObject({
      shape: 'event',
      title: 'Dentist',
      typeLabel: 'Event',
      source: { id: 'google', name: 'Google', icon: provider.iconUrl },
    });
  });

  it('makes a picture’s path from the operation, through the share it is reached by', () => {
    const file = {
      ...type,
      view: { shape: 'file', preview: { operation: 'preview' } } as const,
    };
    const card = resolveView(
      file,
      {
        type: type.id,
        providerId: 'p',
        ownerId: 'o',
        id: 'a b',
        updatedAt: '2026-01-01T00:00:00Z',
        access: { permissions: ['read'], via: { type: 'calendar.calendar', id: 'c' } },
        data: {},
      },
      'en',
    );
    expect(card).toMatchObject({
      preview:
        '/api/entities/calendar.event/p/o/a%20b/operations/preview?via=calendar.calendar%3Ac&v=2026-01-01T00%3A00%3A00Z',
    });
  });

  it('previews what a tool is about to do', () => {
    expect(resolveToolPreview(type, 'schedule', { title: 'Lunch' }, 'en')).toMatchObject({
      shape: 'event',
      title: 'Lunch',
      start: '',
    });
    expect(resolveToolPreview(type, 'nothing', {}, 'en')).toBeUndefined();
  });
});
