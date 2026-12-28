import { z } from 'zod';
import {
  EntityToolSchema,
  MAX_TOOLS_PER_TYPE,
  RESERVED_TOOL_FIELDS,
  type ToolEffect,
  ToolMessagesSchema,
  ToolNameSchema,
  type ToolTarget,
} from './entity-tools.ts';
import {
  type EntityView,
  EntityViewSchema,
  schemaHasField,
  ViewTextKeySchema,
  viewProblems,
} from './entity-view.ts';
import {
  ANY_TYPE,
  type DeclarablePermission,
  type DelegablePermission,
  ENTITY_TYPE_ID_PATTERN,
  ENTITY_TYPE_NAME_PATTERN,
  isAnyTypePermission,
  type TypePermission,
  typePermission,
} from './permissions.ts';
import { LOCALES } from './preferences.ts';

/*
 * Entity types (see docs/architecture/entities/entity-types.md): what apps bring to the
 * platform, written once in a type package (`@ismou-workspace/calendar-contracts`). The core keeps the
 * definitions it receives in manifests and reads only their envelope: permissions, operations,
 * parent, translations. It never reads an entity's data.
 */

/** The permission every type has, every other one builds on, and lists and reads need. */
export const READ_PERMISSION = 'read';
/** The permission every type has: sharing what one holds. */
export const SHARE_PERMISSION = 'share';
/** The operations every provider of a type serves. */
export const REQUIRED_OPERATIONS = ['list', 'read'] as const;
/** The writes most types have; a type may leave any out, and a provider may not implement them. */
export const STANDARD_OPERATIONS = ['list', 'read', 'create', 'update', 'delete'] as const;

export type StandardOperation = (typeof STANDARD_OPERATIONS)[number];

export const EntityTypeIdSchema = z
  .string()
  .max(80)
  .regex(ENTITY_TYPE_ID_PATTERN, 'Expected `<namespace>.<name>` in lowercase kebab-case');

const NameSchema = z
  .string()
  .max(40)
  .regex(ENTITY_TYPE_NAME_PATTERN, 'Expected a lowercase kebab-case name');

const LabelSchema = z.string().trim().min(1).max(120);

/** A field of an entity's data, named in its definition. */
const DataFieldSchema = z
  .string()
  .regex(/^[a-zA-Z][a-zA-Z0-9]*$/)
  .max(40);

/** A share level of a type's own: `organizer`. `custom` is the name of no level. */
const LevelIdSchema = NameSchema.refine((id) => id !== 'custom', {
  message: '`custom` names the sets of permissions no level matches.',
});

/** How a level reads in share dialogs. */
const LevelMessagesSchema = z.object({
  name: LabelSchema,
  hint: z.string().trim().max(280).optional(),
});

/** How a permission reads, on the consent screen and in share dialogs. */
export const PermissionMessagesSchema = z.object({
  label: LabelSchema,
  description: z.string().trim().max(280),
});

export const EntityTypeMessagesSchema = z.object({
  /** One entity: "Event". */
  name: LabelSchema,
  /** Several: "Events". */
  plural: LabelSchema,
  permissions: z.record(NameSchema, PermissionMessagesSchema),
  operations: z.record(NameSchema, LabelSchema),
  /** Each kind's name: "Document", "Spreadsheet". */
  kinds: z.record(NameSchema, LabelSchema).default({}),
  /**
   * Each action's label, `{app}` standing for the handling app's name: "Open with {app}". An
   * action whose label has no `{app}` names what it does alone ("New").
   */
  actions: z.record(NameSchema, LabelSchema).default({}),
  /** Each tool in a person's words. */
  tools: z.record(ToolNameSchema, ToolMessagesSchema).default({}),
  /** The words its views use (`{ message: 'key' }`, a fact's label). */
  texts: z.record(ViewTextKeySchema, LabelSchema).default({}),
  /** Labels of the tools' input fields, for a person: `start` → "Starts". */
  fields: z.record(DataFieldSchema, LabelSchema).default({}),
  /** Each of the type's own share levels in words. */
  levels: z.record(LevelIdSchema, LevelMessagesSchema).optional(),
});

export type EntityTypeMessages = z.infer<typeof EntityTypeMessagesSchema>;

const LocaleKeySchema = z.enum(LOCALES);

/**
 * How an entity of the type that is a file gives its bytes: the type's own operation answering
 * them (`GET`), and the data fields naming it. An entity is a file when its `contentTypeField`
 * holds a string (a drive's folder has none: it is no file).
 */
export const EntityFileSchema = z.strictObject({
  operation: NameSchema,
  nameField: DataFieldSchema,
  contentTypeField: DataFieldSchema,
  sizeField: DataFieldSchema,
});

export type EntityFile = z.infer<typeof EntityFileSchema>;

export const EntityTypeDefinitionSchema = z
  .strictObject({
    id: EntityTypeIdSchema,
    /** Raised by every change, which only adds; anything breaking is a new type id. */
    version: z.int().min(1).max(1_000_000),
    /** The type of an entity's parent: the same provider and owner always hold both. */
    parent: EntityTypeIdSchema.nullable(),
    /** The data fields naming an entity, joined by spaces (share dialogs, logs). */
    titleFields: z.array(DataFieldSchema).min(1).max(4),
    /** The JSON Schema of an entity's data: views are checked against it, data never is. */
    schema: z.record(z.string(), z.json()),
    /** Each permission → the one it builds on (`null` for `read` only). */
    permissions: z.record(NameSchema, NameSchema.nullable()),
    /** Each operation → the permission it needs. */
    operations: z.record(NameSchema, NameSchema),
    /** How its entities look, in the bar, in Artemis's answers, in pickers. */
    view: EntityViewSchema.optional(),
    /** What Artemis can do with it. */
    tools: z.record(ToolNameSchema, EntityToolSchema).default({}),
    /** Every provider's `list` takes `search` and `limit` (`SEARCH_PARAMS`): the bar asks it. */
    searchable: z.boolean().default(false),
    /**
     * What moving to another source loses: each data field, when it holds something, and the text
     * saying so (a key of `texts`). See `describeSourceMove` in `app-client`.
     */
    lostInMove: z
      .array(z.strictObject({ field: DataFieldSchema, message: ViewTextKeySchema }))
      .max(10)
      .default([]),
    /** The JSON Schema of what `list` takes besides `search`, `limit` and `within`: Artemis reads it. */
    listParams: z.record(z.string(), z.json()).optional(),
    /**
     * The share levels of a type the three computed ones (`SHARE_LEVELS`) don't fit, weakest
     * first, each with every permission its own build on.
     */
    levels: z
      .array(z.strictObject({ id: LevelIdSchema, permissions: z.array(NameSchema).min(1) }))
      .min(2)
      .max(6)
      .optional(),
    /**
     * The kinds of entities of the type that apps may handle apart (a drive item is a document,
     * a spreadsheet...); the type package says how an entity's kind is known.
     */
    kinds: z.array(NameSchema).max(50).default([]),
    /**
     * What other apps can do with an entity, by name (`open`, `new`, `preview`), the handling
     * apps saying which they handle (`handles`). Each needs a permission on the entity (on the
     * parent it creates in, for `new`), and runs on a `page` of the handling app (the browser
     * goes there) or its `server` (the core calls it and passes its answer on).
     */
    actions: z
      .record(
        NameSchema,
        z.strictObject({ permission: NameSchema, target: z.enum(['page', 'server']) }),
      )
      .default({}),
    /** Whether its entities may be files, and how their bytes are read (see `EntityFileSchema`). */
    file: EntityFileSchema.optional(),
    /** English at least. */
    messages: z
      .partialRecord(LocaleKeySchema, EntityTypeMessagesSchema)
      .refine((messages) => messages.en !== undefined, {
        message: 'English messages are required.',
      }),
  })
  .superRefine((definition, context) => {
    for (const problem of entityTypeProblems(definition)) {
      context.addIssue({ code: 'custom', message: problem });
    }
  });

export type EntityTypeDefinition = z.infer<typeof EntityTypeDefinitionSchema>;

/** What makes a definition unusable, as sentences (none: it is valid). */
export function entityTypeProblems(definition: {
  id: string;
  parent: string | null;
  permissions: Record<string, string | null>;
  operations: Record<string, string>;
  titleFields: readonly string[];
  schema: Record<string, unknown>;
  view?: EntityView;
  tools?: Record<string, z.infer<typeof EntityToolSchema>>;
  lostInMove?: readonly { field: string; message: string }[];
  levels?: readonly ShareLevelDefinition[];
  kinds?: readonly string[];
  actions?: Record<string, EntityAction>;
  file?: EntityFile;
  messages: Partial<Record<string, Partial<EntityTypeMessages>>>;
}): string[] {
  const problems: string[] = [];
  const { permissions, operations, kinds = [], actions = {}, file } = definition;
  if (file && !Object.hasOwn(operations, file.operation)) {
    problems.push(`Its files are read by \`${file.operation}\`, which is not an operation.`);
  }
  if (permissions[READ_PERMISSION] !== null) {
    problems.push('`read` must be a permission building on nothing.');
  }
  if (!Object.hasOwn(permissions, SHARE_PERMISSION)) problems.push('`share` must be a permission.');
  for (const [name, base] of Object.entries(permissions)) {
    if (name !== READ_PERMISSION && base === null) {
      problems.push(`\`${name}\` must build on another permission: only \`read\` is the root.`);
    } else if (base !== null && !Object.hasOwn(permissions, base)) {
      problems.push(`\`${name}\` builds on \`${base}\`, which is not a permission of the type.`);
    }
  }
  for (const name of Object.keys(permissions)) {
    const seen = new Set<string>();
    let current: string | null | undefined = name;
    while (current) {
      if (seen.has(current)) {
        problems.push(`\`${name}\` builds on itself.`);
        break;
      }
      seen.add(current);
      current = permissions[current];
    }
  }
  for (const operation of REQUIRED_OPERATIONS) {
    if (operations[operation] !== READ_PERMISSION) {
      problems.push(`\`${operation}\` must be an operation needing \`read\`.`);
    }
  }
  for (const [operation, permission] of Object.entries(operations)) {
    if (!Object.hasOwn(permissions, permission)) {
      problems.push(
        `\`${operation}\` needs \`${permission}\`, which is not a permission of the type.`,
      );
    }
  }
  for (const [action, { permission }] of Object.entries(actions)) {
    if (!Object.hasOwn(permissions, permission)) {
      problems.push(
        `\`${action}\` needs \`${permission}\`, which is not a permission of the type.`,
      );
    }
  }
  const texts = Object.keys(definition.messages.en?.texts ?? {});
  for (const field of definition.titleFields) {
    if (!schemaHasField(definition.schema, field))
      problems.push(`Its title reads \`${field}\`, which the schema lacks.`);
  }
  for (const { field, message } of definition.lostInMove ?? []) {
    if (!schemaHasField(definition.schema, field))
      problems.push(`A move loses \`${field}\`, which the schema lacks.`);
    if (!texts.includes(message)) problems.push(`The en messages lack the text \`${message}\`.`);
  }
  if (definition.view) {
    problems.push(
      ...viewProblems(definition.view, {
        schema: definition.schema,
        operations: Object.keys(operations),
        texts,
        complete: true,
      }),
    );
  }
  problems.push(...toolProblems(definition, texts), ...levelProblems(definition));
  if (new Set(kinds).size !== kinds.length) problems.push('A kind is declared twice.');
  for (const [locale, messages] of Object.entries(definition.messages)) {
    for (const name of Object.keys(permissions)) {
      if (!messages?.permissions?.[name]) {
        problems.push(`The ${locale} messages lack the permission \`${name}\`.`);
      }
    }
  }
  const english = definition.messages.en;
  for (const kind of kinds) {
    if (!english?.kinds?.[kind]) problems.push(`The en messages lack the kind \`${kind}\`.`);
  }
  for (const action of Object.keys(actions)) {
    if (!english?.actions?.[action])
      problems.push(`The en messages lack the action \`${action}\`.`);
  }
  return problems;
}

type CheckedDefinition = Parameters<typeof entityTypeProblems>[0];

function toolProblems(definition: CheckedDefinition, texts: readonly string[]): string[] {
  const problems: string[] = [];
  const tools = Object.entries(definition.tools ?? {});
  if (tools.length > MAX_TOOLS_PER_TYPE) problems.push(`At most ${MAX_TOOLS_PER_TYPE} tools.`);
  for (const [name, tool] of tools) {
    if (!Object.hasOwn(definition.permissions, tool.permission))
      problems.push(`\`${name}\` needs \`${tool.permission}\`, which is not a permission.`);
    if (tool.target === 'parent' && definition.parent === null)
      problems.push(`\`${name}\` acts in a parent, which the type has none of.`);
    if (tool.input.type !== 'object') problems.push(`\`${name}\` takes an object.`);
    const fields = Object.keys((tool.input.properties as object | undefined) ?? {});
    for (const field of RESERVED_TOOL_FIELDS) {
      if (fields.includes(field)) problems.push(`\`${name}\` can't take a field \`${field}\`.`);
    }
    if (tool.editWith && !Object.hasOwn(definition.tools ?? {}, tool.editWith))
      problems.push(`\`${name}\` is edited with \`${tool.editWith}\`, which is not a tool.`);
    if (tool.preview) {
      problems.push(
        ...viewProblems(tool.preview, {
          schema: tool.input,
          operations: [],
          texts,
          complete: false,
        }),
      );
    }
    for (const [locale, messages] of Object.entries(definition.messages)) {
      if (!messages?.tools?.[name])
        problems.push(`The ${locale} messages lack the tool \`${name}\`.`);
    }
  }
  return problems;
}

function levelProblems(definition: CheckedDefinition): string[] {
  const problems: string[] = [];
  const levels = definition.levels ?? [];
  if (new Set(levels.map(({ id }) => id)).size !== levels.length) {
    problems.push('A level is declared twice.');
  }
  for (const { id, permissions } of levels) {
    for (const name of permissions) {
      if (!Object.hasOwn(definition.permissions, name))
        problems.push(`The level \`${id}\` gives \`${name}\`, which is not a permission.`);
    }
    const closed = closePermissions(definition, permissions);
    if (!permissions.includes(READ_PERMISSION) || closed.some((p) => !permissions.includes(p)))
      problems.push(`The level \`${id}\` lacks a permission its own build on.`);
    for (const [locale, messages] of Object.entries(definition.messages)) {
      if (!messages?.levels?.[id])
        problems.push(`The ${locale} messages lack the level \`${id}\`.`);
    }
  }
  return problems;
}

/** The permission an operation needs, or `undefined` when the type has no such operation. */
export function operationPermission(
  definition: Pick<EntityTypeDefinition, 'operations'>,
  operation: string,
): string | undefined {
  return Object.hasOwn(definition.operations, operation)
    ? definition.operations[operation]
    : undefined;
}

/** Where an action runs: on a page of the handling app, or on its server (through the core). */
export const ACTION_TARGETS = ['page', 'server'] as const;

export type ActionTarget = (typeof ACTION_TARGETS)[number];

export interface EntityAction {
  permission: string;
  target: ActionTarget;
}

/** An action of the type, or `undefined` when it has no such action. */
export function entityAction(
  definition: Pick<EntityTypeDefinition, 'actions'>,
  action: string,
): EntityAction | undefined {
  return Object.hasOwn(definition.actions, action) ? definition.actions[action] : undefined;
}

/** An action's label for a handling app: "Open with Office". */
export function actionLabel(messages: EntityTypeMessages, action: string, appName: string): string {
  return (messages.actions[action] ?? action).replaceAll('{app}', appName);
}

/** A permission and everything it builds on, down to `read`. */
export function permissionChain(
  definition: Pick<EntityTypeDefinition, 'permissions'>,
  permission: string,
): string[] {
  const chain: string[] = [];
  let current: string | null | undefined = permission;
  while (current && Object.hasOwn(definition.permissions, current) && !chain.includes(current)) {
    chain.push(current);
    current = definition.permissions[current];
  }
  return chain;
}

/** A set of permissions completed with everything they build on (unknown names dropped). */
export function closePermissions(
  definition: Pick<EntityTypeDefinition, 'permissions'>,
  permissions: readonly string[],
): string[] {
  const closed = new Set(
    permissions.flatMap((permission) => permissionChain(definition, permission)),
  );
  return Object.keys(definition.permissions).filter((permission) => closed.has(permission));
}

/** Every permission of the type: what an owner holds. */
export function allPermissions(definition: Pick<EntityTypeDefinition, 'permissions'>): string[] {
  return Object.keys(definition.permissions);
}

/** The type permissions (scopes) of a type: `calendar.event:read`... */
export function typePermissionsOf(definition: EntityTypeDefinition): TypePermission[] {
  return allPermissions(definition).map((permission) => typePermission(definition.id, permission));
}

/**
 * A manifest's permissions with each `*:<name>` expanded over the types: the permission `<name>`
 * of every type declaring it, in the types' order (`*:read` → `calendar.event:read`,
 * `drive.item:read`...). Concrete permissions stay as they are; duplicates go.
 */
export function expandPermissions(
  declared: readonly DeclarablePermission[],
  types: readonly Pick<EntityTypeDefinition, 'id' | 'permissions'>[],
): DelegablePermission[] {
  const expanded = declared.flatMap((permission): DelegablePermission[] => {
    if (!isAnyTypePermission(permission)) return [permission];
    const name = permission.slice(ANY_TYPE.length + 1);
    return types
      .filter((type) => Object.hasOwn(type.permissions, name))
      .map((type) => typePermission(type.id, name));
  });
  return [...new Set(expanded)];
}

/** What an entity that is a file says of itself; `undefined` for the rest (a folder). */
export interface EntityFileDescription {
  name: string;
  contentType: string;
  /** In bytes; `null` when its data says none. */
  size: number | null;
}

/**
 * Whether an entity of the type is a file, and which: its name, type and size, read from the
 * fields its definition's `file` names. `undefined` when the type has no files, or this entity
 * has no content type.
 */
export function entityFileOf(
  definition: Pick<EntityTypeDefinition, 'file'>,
  data: unknown,
): EntityFileDescription | undefined {
  const file = definition.file;
  if (!file || typeof data !== 'object' || data === null) return undefined;
  const fields = data as Record<string, unknown>;
  const contentType = fields[file.contentTypeField];
  if (typeof contentType !== 'string') return undefined;
  const name = fields[file.nameField];
  const size = fields[file.sizeField];
  return {
    name: typeof name === 'string' ? name : '',
    contentType,
    size: typeof size === 'number' && Number.isFinite(size) ? size : null,
  };
}

/**
 * An entity's title, from the data fields its type names (`titleFields`), joined by spaces;
 * `''` when none holds text.
 */
export function entityTitleOf(
  definition: Pick<EntityTypeDefinition, 'titleFields'>,
  data: unknown,
): string {
  if (typeof data !== 'object' || data === null) return '';
  const fields = data as Record<string, unknown>;
  return definition.titleFields
    .map((field) => fields[field])
    .filter((value): value is string => typeof value === 'string' && value.trim() !== '')
    .join(' ')
    .trim();
}

/** The messages of a type in a locale, English when it has none. */
export function entityTypeMessages(
  definition: Pick<EntityTypeDefinition, 'messages'>,
  locale: string,
): EntityTypeMessages {
  const messages = definition.messages as Partial<Record<string, EntityTypeMessages>>;
  return messages[locale] ?? (messages.en as EntityTypeMessages);
}

/*
 * Share levels: words of web clients only. The core and the providers know permissions; a web
 * client offers a type's own levels, or three worked out from it.
 */

/** The levels of a type declaring none. */
export const SHARE_LEVELS = ['reader', 'writer', 'manager'] as const;

export type ComputedShareLevel = (typeof SHARE_LEVELS)[number];
/** A computed level, or one of the type's own. */
export type ShareLevel = string;

export interface ShareLevelDefinition {
  id: string;
  permissions: string[];
}

type LeveledType = Pick<EntityTypeDefinition, 'permissions' | 'levels'>;

/** The ids of a type's levels, weakest first. */
export function shareLevelsOf(definition: Pick<EntityTypeDefinition, 'levels'>): ShareLevel[] {
  return definition.levels?.map(({ id }) => id) ?? [...SHARE_LEVELS];
}

/** The permissions a level grants on entities of a type: none for a level it doesn't have. */
export function levelPermissions(definition: LeveledType, level: ShareLevel): string[] {
  if (definition.levels) {
    const found = definition.levels.find(({ id }) => id === level);
    return closePermissions(definition, found?.permissions ?? []);
  }
  const all = allPermissions(definition);
  switch (level) {
    case 'reader':
      return [READ_PERMISSION];
    case 'writer':
      // Every permission that neither is `share` nor builds on it.
      return all.filter(
        (permission) => !permissionChain(definition, permission).includes(SHARE_PERMISSION),
      );
    case 'manager':
      return all;
    default:
      return [];
  }
}

/** The level a set of permissions amounts to, or `custom` when it matches none. */
export function shareLevelOf(
  definition: LeveledType,
  permissions: readonly string[],
): ShareLevel | 'custom' {
  const held = new Set(closePermissions(definition, permissions));
  for (const level of shareLevelsOf(definition).reverse()) {
    const expected = levelPermissions(definition, level);
    if (expected.length === held.size && expected.every((permission) => held.has(permission))) {
      return level;
    }
  }
  return 'custom';
}

/** The levels an account holding `held` may grant: those whose permissions it all holds. */
export function grantableLevels(definition: LeveledType, held: readonly string[]): ShareLevel[] {
  return shareLevelsOf(definition).filter((level) =>
    levelPermissions(definition, level).every((permission) => held.includes(permission)),
  );
}

export const EntityTypeListSchema = z.object({
  types: z.array(EntityTypeDefinitionSchema),
});

export type EntityTypeList = z.infer<typeof EntityTypeListSchema>;

/** A tool as a type package writes it: its input a zod object. */
export interface EntityToolDeclaration {
  description: string;
  input: z.ZodObject;
  permission: string;
  target: ToolTarget;
  effect: ToolEffect;
  preview?: EntityView;
  files?: { min: number; max: number };
  editWith?: string;
}

export interface EntityTypeDeclaration {
  id: string;
  version: number;
  parent: string | null;
  titleFields: string[];
  /** The zod schema of an entity's data: its JSON Schema goes into the definition. */
  data: z.ZodType;
  permissions: Record<string, string | null>;
  operations: Record<string, string>;
  view?: EntityView;
  tools?: Record<string, EntityToolDeclaration>;
  searchable?: boolean;
  lostInMove?: { field: string; message: string }[];
  /** What `list` takes besides `search`, `limit` and `within`: JSON Schema in the definition. */
  listParams?: z.ZodObject;
  levels?: ShareLevelDefinition[];
  kinds?: string[];
  actions?: Record<string, EntityAction>;
  file?: EntityFile;
  messages: z.input<typeof EntityTypeDefinitionSchema>['messages'];
}

/**
 * A type package's definition, from its zod data schema: validated now, so a type package with
 * an inconsistent definition fails its own tests rather than an enrollment.
 */
export function defineEntityType({
  data,
  tools,
  listParams,
  ...declaration
}: EntityTypeDeclaration): EntityTypeDefinition {
  const accepted = (schema: z.ZodType) =>
    z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  return EntityTypeDefinitionSchema.parse({
    ...declaration,
    schema: z.toJSONSchema(data, { io: 'output', unrepresentable: 'any' }),
    ...(listParams && { listParams: accepted(listParams) }),
    ...(tools && {
      tools: Object.fromEntries(
        Object.entries(tools).map(([name, { input, ...tool }]) => [
          name,
          { ...tool, input: accepted(input) },
        ]),
      ),
    }),
  });
}
