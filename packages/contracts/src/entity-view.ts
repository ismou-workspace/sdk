import { z } from 'zod';
import { AvatarSchema } from './entities/avatar.entity.ts';
import { IconNameSchema, StatusToneSchema, TintSchema } from './looks.ts';

/*
 * Views: how a type's entities look, declared once in its type package, as data. The core passes
 * them on and never resolves them; web clients, mobile apps and Artemis do (`resolveView`).
 */

/** A path in the data: `from.name`, `emails.0.address`. Four steps at most. */
const FieldPathSchema = z
  .string()
  .max(120)
  .regex(/^[a-zA-Z][a-zA-Z0-9]*(\.([a-zA-Z][a-zA-Z0-9]*|\d{1,2})){0,3}$/);
/** A key of the type's `texts`: `noSubject`, `no-subject`. */
export const ViewTextKeySchema = z
  .string()
  .max(40)
  .regex(/^[a-z][a-zA-Z0-9-]*$/);
const OperationSchema = z
  .string()
  .max(40)
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);

export const ViewFieldSourceSchema = z.strictObject({ field: FieldPathSchema });
export const ViewOperationSourceSchema = z.strictObject({ operation: OperationSchema });
export const ViewMessageSourceSchema = z.strictObject({ message: ViewTextKeySchema });
export const ViewSourceSchema = z.union([
  ViewFieldSourceSchema,
  ViewOperationSourceSchema,
  ViewMessageSourceSchema,
]);
export type ViewSource = z.infer<typeof ViewSourceSchema>;

/** One source, or several: the first that isn't empty wins. */
export const ViewSlotSchema = z.union([ViewSourceSchema, z.array(ViewSourceSchema).min(1).max(6)]);
export type ViewSlot = z.infer<typeof ViewSlotSchema>;

export const VIEW_FACT_FORMATS = ['text', 'number', 'bytes', 'date', 'datetime'] as const;
export const ViewFactSchema = z.strictObject({
  /** A key of the type's `texts`. */
  label: ViewTextKeySchema,
  value: ViewSlotSchema,
  format: z.enum(VIEW_FACT_FORMATS).optional(),
});

const optional = ViewSlotSchema.optional();

/**
 * Every slot may be left out here; `viewProblems` asks a type's view for `start`, `end`, `from` and
 * `date`. Without `title`, `name` or `subject`, the title is the entity's (`titleFields`).
 */
export const EntityViewSchema = z.discriminatedUnion('shape', [
  z.strictObject({
    shape: z.literal('record'),
    title: optional,
    subtitle: optional,
    /** An icon's name, always the same for the type. */
    icon: IconNameSchema.optional(),
    image: optional,
    tint: optional,
    status: optional,
    facts: z.array(ViewFactSchema).max(6).optional(),
  }),
  z.strictObject({
    shape: z.literal('event'),
    title: optional,
    start: optional,
    end: optional,
    allDay: optional,
    timeZone: optional,
    place: optional,
    tint: optional,
  }),
  z.strictObject({
    shape: z.literal('message'),
    from: optional,
    /** Who it goes to: an approval heads a send with it. */
    to: optional,
    subject: optional,
    excerpt: optional,
    date: optional,
    unread: optional,
    /** A list: its length counts. */
    attachments: optional,
  }),
  z.strictObject({
    shape: z.literal('person'),
    name: optional,
    photo: optional,
    email: optional,
    phone: optional,
  }),
  z.strictObject({
    shape: z.literal('file'),
    name: optional,
    contentType: optional,
    size: optional,
    preview: optional,
  }),
  z.strictObject({
    shape: z.literal('note'),
    title: optional,
    excerpt: optional,
    tint: optional,
  }),
]);
export type EntityView = z.infer<typeof EntityViewSchema>;

/** The slots a type's view can't do without. */
const REQUIRED_SLOTS: Partial<Record<EntityView['shape'], readonly string[]>> = {
  event: ['start', 'end'],
  message: ['from', 'date'],
};

const title = z.string();
const tint = TintSchema.optional();
const text = z.string().optional();
const base = {
  type: z.string(),
  typeLabel: z.string(),
  /** Set for what a source keeps: its mark. */
  source: z.object({ id: z.string(), icon: z.string(), name: z.string() }).optional(),
};

/**
 * A view filled in: what `ui` draws. An empty title shows as "Untitled". A picture is an absolute
 * address, or a path of the core's API (`/api/entities/…`) the client makes its own.
 */
export const EntityCardSchema = z.discriminatedUnion('shape', [
  z.object({
    ...base,
    shape: z.literal('record'),
    title,
    subtitle: text,
    icon: text,
    image: text,
    tint,
    status: z.object({ tone: StatusToneSchema, label: z.string() }).optional(),
    facts: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  }),
  z.object({
    ...base,
    shape: z.literal('event'),
    title,
    /** Empty in a tool's preview that has none; the same for `date` below. */
    start: z.string(),
    end: z.string(),
    allDay: z.boolean().optional(),
    timeZone: text,
    place: text,
    tint,
  }),
  z.object({
    ...base,
    shape: z.literal('message'),
    from: z.string(),
    subject: title,
    excerpt: text,
    date: z.string(),
    unread: z.boolean().optional(),
    attachments: z.array(z.object({ name: z.string(), contentType: text })).optional(),
  }),
  z.object({
    ...base,
    shape: z.literal('person'),
    name: title,
    photo: text,
    /** The drawn face, when there is no photo. */
    seed: text,
    email: text,
    phone: text,
  }),
  z.object({
    ...base,
    shape: z.literal('file'),
    name: title,
    contentType: text,
    size: z.number().optional(),
    preview: text,
  }),
  z.object({ ...base, shape: z.literal('note'), title, excerpt: text, tint }),
  z.object({ ...base, shape: z.literal('plain'), title }),
]);
export type EntityCard = z.infer<typeof EntityCardSchema>;

/** What a view is read against. */
export interface ViewContext {
  type: string;
  typeLabel: string;
  source?: EntityCard['source'];
  texts: Readonly<Record<string, string>>;
  /** The entity's title from its `titleFields`, when the view names none. */
  title: string;
  locale: string;
  /** Where an operation answers a picture; `undefined`: it can't. */
  pictureUrl: (operation: string) => string | undefined;
}

const isEmpty = (value: unknown) =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

function readField(data: unknown, path: string): unknown {
  let value = data;
  for (const step of path.split('.')) {
    if (typeof value !== 'object' || value === null || !Object.hasOwn(value, step))
      return undefined;
    value = (value as Record<string, unknown>)[step];
  }
  return value;
}

type Resolved = { value: unknown } | { operation: string } | undefined;

function resolveSlot(source: ViewSlot | undefined, data: unknown, context: ViewContext): Resolved {
  if (!source) return undefined;
  for (const candidate of Array.isArray(source) ? source : [source]) {
    if ('operation' in candidate) return { operation: candidate.operation };
    const value =
      'field' in candidate ? readField(data, candidate.field) : context.texts[candidate.message];
    if (!isEmpty(value)) return { value };
  }
  return undefined;
}

function formatFact(value: unknown, format: (typeof VIEW_FACT_FORMATS)[number], locale: string) {
  if (typeof value === 'number') {
    if (format !== 'bytes') return value.toLocaleString(locale);
    const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];
    const step = value < 1 ? 0 : Math.min(Math.floor(Math.log10(value) / 3), units.length - 1);
    return (value / 1000 ** step).toLocaleString(locale, {
      style: 'unit',
      unit: units[step],
      maximumFractionDigits: 1,
    });
  }
  if (typeof value !== 'string') return undefined;
  if (format === 'date' || format === 'datetime') {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    // A day alone has no time zone: read as UTC, it is written as UTC.
    const day = /^\d{4}-\d{2}-\d{2}$/.test(value);
    return date.toLocaleString(locale, {
      dateStyle: 'medium',
      ...(format === 'datetime' && !day ? { timeStyle: 'short' } : {}),
      ...(day ? { timeZone: 'UTC' } : {}),
    });
  }
  return value;
}

/** Fills a view in. Missing or unusable data empties a slot, and never throws. */
export function fillView(
  view: EntityView | undefined,
  data: unknown,
  context: ViewContext,
): EntityCard {
  const value = (source: ViewSlot | undefined): unknown => {
    const found = resolveSlot(source, data, context);
    return found && 'value' in found ? found.value : undefined;
  };
  const string = (source: ViewSlot | undefined): string | undefined => {
    const found = value(source);
    return typeof found === 'string' || typeof found === 'number' ? String(found) : undefined;
  };
  const picture = (source: ViewSlot | undefined): { photo?: string; seed?: string } => {
    const found = resolveSlot(source, data, context);
    if (!found) return {};
    if ('operation' in found) return { photo: context.pictureUrl(found.operation) };
    if (typeof found.value === 'string') return { photo: found.value };
    const avatar = AvatarSchema.safeParse(found.value).data;
    if (!avatar) return {};
    return avatar.kind === 'file' ? { photo: avatar.url } : { seed: avatar.seed };
  };
  const tint = (source: ViewSlot | undefined) => TintSchema.safeParse(string(source)).data;
  const title = (source: ViewSlot | undefined) => string(source) ?? context.title;
  const card = {
    type: context.type,
    typeLabel: context.typeLabel,
    ...(context.source && { source: context.source }),
  };
  switch (view?.shape) {
    case undefined:
      return { ...card, shape: 'plain', title: context.title };
    case 'record': {
      const status = string(view.status);
      const facts = (view.facts ?? []).flatMap(({ label, value: source, format = 'text' }) => {
        const written = formatFact(value(source), format, context.locale);
        return written ? [{ label: context.texts[label] ?? label, value: written }] : [];
      });
      return {
        ...card,
        shape: 'record',
        title: title(view.title),
        subtitle: string(view.subtitle),
        icon: view.icon,
        image: picture(view.image).photo,
        tint: tint(view.tint),
        status: status ? { tone: 'neutral', label: status } : undefined,
        facts: facts.length > 0 ? facts : undefined,
      };
    }
    case 'event':
      return {
        ...card,
        shape: 'event',
        title: title(view.title),
        start: string(view.start) ?? '',
        end: string(view.end) ?? '',
        allDay: value(view.allDay) === true,
        timeZone: string(view.timeZone),
        place: string(view.place),
        tint: tint(view.tint),
      };
    case 'message': {
      const files = z
        .array(z.object({ name: z.string(), contentType: z.string().optional() }))
        .safeParse(value(view.attachments)).data;
      return {
        ...card,
        shape: 'message',
        from: string(view.from) ?? '',
        subject: title(view.subject),
        excerpt: string(view.excerpt),
        date: string(view.date) ?? '',
        unread: value(view.unread) === true,
        attachments: files?.length ? files : undefined,
      };
    }
    case 'person':
      return {
        ...card,
        shape: 'person',
        name: title(view.name),
        ...picture(view.photo),
        email: string(view.email),
        phone: string(view.phone),
      };
    case 'file': {
      const size = value(view.size);
      return {
        ...card,
        shape: 'file',
        name: title(view.name),
        contentType: string(view.contentType),
        size: typeof size === 'number' ? size : undefined,
        preview: picture(view.preview).photo,
      };
    }
    case 'note':
      return {
        ...card,
        shape: 'note',
        title: title(view.title),
        excerpt: string(view.excerpt),
        tint: tint(view.tint),
      };
  }
}

type JsonSchema = Record<string, unknown>;

/** Whether a JSON Schema has a value at `path`: through objects, lists, unions (one case is enough) and `$ref`s. */
export function schemaHasField(root: JsonSchema, path: string): boolean {
  const follow = (node: unknown, steps: readonly string[], depth: number): boolean => {
    if (steps.length === 0) return true;
    if (depth > 40 || typeof node !== 'object' || node === null) return false;
    const schema = node as JsonSchema;
    if (typeof schema.$ref === 'string') {
      const target = schema.$ref
        .replace(/^#\/?/, '')
        .split('/')
        .filter(Boolean)
        .reduce<unknown>((at, key) => (at as JsonSchema | undefined)?.[key], root);
      return follow(target, steps, depth + 1);
    }
    for (const key of ['anyOf', 'oneOf', 'allOf']) {
      const branches = schema[key];
      if (Array.isArray(branches) && branches.some((branch) => follow(branch, steps, depth + 1)))
        return true;
    }
    const [step = '', ...rest] = steps;
    if (/^\d+$/.test(step)) {
      const [first] = (schema.prefixItems as unknown[] | undefined) ?? [schema.items];
      return !!first && follow(first, rest, depth + 1);
    }
    const properties = schema.properties as JsonSchema | undefined;
    return properties && Object.hasOwn(properties, step)
      ? follow(properties[step], rest, depth + 1)
      : false;
  };
  return follow(root, path.split('.'), 0);
}

/** What makes a view unusable against the schema of what it shows, as sentences. */
export function viewProblems(
  view: EntityView,
  {
    schema,
    operations,
    texts,
    complete,
  }: {
    schema: JsonSchema;
    /** The operations a picture may come from: none for a tool's preview. */
    operations: readonly string[];
    /** The keys of the type's English `texts`. */
    texts: readonly string[];
    /** A type's view, rather than a tool's preview: its required slots are there. */
    complete: boolean;
  },
): string[] {
  const problems: string[] = [];
  const { shape, ...slots } = view;
  const check = (value: ViewSlot) => {
    for (const source of Array.isArray(value) ? value : [value]) {
      if ('field' in source && !schemaHasField(schema, source.field))
        problems.push(`The view shows \`${source.field}\`, which the schema lacks.`);
      if ('operation' in source && !operations.includes(source.operation))
        problems.push(`The view's picture is \`${source.operation}\`, which isn't an operation.`);
      if ('message' in source && !texts.includes(source.message))
        problems.push(`The en messages lack the text \`${source.message}\`.`);
    }
  };
  for (const [name, value] of Object.entries(slots)) {
    if (value === undefined || name === 'icon') continue;
    if (name === 'facts') {
      for (const fact of value as z.infer<typeof ViewFactSchema>[]) {
        check(fact.value);
        if (!texts.includes(fact.label))
          problems.push(`The en messages lack the text \`${fact.label}\`.`);
      }
    } else check(value as ViewSlot);
  }
  for (const name of (complete && REQUIRED_SLOTS[shape]) || []) {
    if (!(name in slots)) problems.push(`A view of shape \`${shape}\` fills \`${name}\`.`);
  }
  return problems;
}
