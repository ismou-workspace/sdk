import { z } from 'zod';
import { EntityRefSchema } from './entities.ts';
import { EntityTypeIdSchema } from './entity-types.ts';
import { IconNameSchema, LauncherTintSchema, StatusToneSchema, TintSchema } from './looks.ts';
import { SettingsScopeSchema } from './settings-scopes.ts';

/*
 * Settings (see docs/architecture/settings.md): an app describes them, the core draws them. Both
 * sides check the same schemas. Texts are already in the person's language.
 */

/** The JWT `typ` of the tokens the core signs to call an app's settings. */
export const SETTINGS_TOKEN_TYPE = 'ismou-settings+jwt';
/**
 * `sub` the account, `scope` the settings' scope, `confirmed` the action the account's password
 * was checked for, when it was, `administrator` whether the account administers the platform's
 * apps. One minute.
 */
export const SettingsTokenClaimsSchema = z.object({
  sub: z.string().min(1),
  scope: SettingsScopeSchema,
  confirmed: z.string().min(1).optional(),
  administrator: z.boolean().optional(),
});

/** The pieces the core can draw. Raised by each new kind of field or block. */
export const SETTINGS_VOCABULARY = 1;

export const SETTINGS_PARAMS = {
  of: 'of',
  locale: 'locale',
  vocabulary: 'vocabulary',
  query: 'query',
  filter: 'filter',
  cursor: 'cursor',
  /** An action's ids on a `GET` of options asked from a form: `<action>` or `<action>:<pick>`. */
  form: 'form',
} as const;

export const SETTINGS_LIMITS = {
  entries: 500,
  items: 100,
  options: 200,
  blocks: 50,
  fields: 50,
  text: 100_000,
} as const;

/** The multipart part holding a `SettingsActionCall`; files are in parts named `file:<field>`. */
export const SETTINGS_CALL_PART = 'call';
export const settingsFilePart = (field: string) => `file:${field}`;

const Id = z.string().min(1).max(300);
/** A page, a list, a field, an action: a lowercase kebab-case name. */
export const SettingsNameSchema = z
  .string()
  .max(60)
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, 'Expected a lowercase kebab-case name');
const Label = z.string().min(1).max(200);
const Text = z.string().max(2_000);
/** A path of the app, its query allowed. The core adds nothing to it. */
const Path = z
  .string()
  .max(2_000)
  .regex(/^\/(?!\/)[^\s\\]*$/, 'Expected a path from the app root');

export const SettingsStatusSchema = z.strictObject({
  tone: StatusToneSchema,
  label: z.string().min(1).max(40),
});
export type SettingsStatus = z.infer<typeof SettingsStatusSchema>;

export const SettingsMediaSchema = z.union([
  z.strictObject({ icon: IconNameSchema }),
  z.strictObject({ image: Path }),
  z.strictObject({ account: z.uuidv4() }),
]);
export type SettingsMedia = z.infer<typeof SettingsMediaSchema>;

const Condition = z.strictObject({
  field: SettingsNameSchema,
  in: z
    .array(z.union([z.string(), z.number(), z.boolean(), z.null()]))
    .min(1)
    .max(50),
});
export const SettingsWhenSchema = z.union([
  Condition,
  z.strictObject({ all: z.array(Condition).min(1).max(10) }),
  z.strictObject({ any: z.array(Condition).min(1).max(10) }),
]);
export type SettingsWhen = z.infer<typeof SettingsWhenSchema>;

/** Where something leads: another page of these settings, a path of the app, a web address. */
export const SettingsLinkSchema = z.union([
  z.strictObject({ page: SettingsNameSchema, of: Id.optional() }),
  z.strictObject({ path: Path }),
  z.strictObject({ url: z.url({ protocol: /^(https|mailto)$/ }) }),
]);
export type SettingsLink = z.infer<typeof SettingsLinkSchema>;

/**
 * A piece this vocabulary lacks becomes its `fallback`, or `unsupported`; a known piece badly
 * formed stays an error.
 */
function known(key: 'kind' | 'block', names: readonly string[]) {
  return (value: unknown): unknown => {
    let piece = value;
    for (let depth = 0; depth < 10; depth += 1) {
      if (typeof piece !== 'object' || piece === null) return piece;
      const { [key]: name, fallback, id } = piece as Record<string, unknown>;
      if (typeof name !== 'string' || names.includes(name)) return piece;
      if (fallback === undefined) return { [key]: 'unsupported', ...(key === 'kind' && { id }) };
      piece = fallback;
    }
    return piece;
  };
}

// Fields --------------------------------------------------------------------------------------

export const SettingsOptionSchema = z.strictObject({
  value: z.string().max(300),
  label: Label,
  hint: Text.optional(),
  media: SettingsMediaSchema.optional(),
  group: Label.optional(),
  /** Why it can't be picked. */
  disabled: Text.optional(),
});
export type SettingsOption = z.infer<typeof SettingsOptionSchema>;

const field = {
  id: SettingsNameSchema,
  label: Label,
  hint: Text.optional(),
  placeholder: Text.optional(),
  required: z.boolean().optional(),
  /** Why it can't be changed. */
  disabled: Text.optional(),
  status: SettingsStatusSchema.optional(),
  when: SettingsWhenSchema.optional(),
};
const options = z.array(SettingsOptionSchema).max(SETTINGS_LIMITS.options);
const TEXT_FORMATS = ['plain', 'email', 'url', 'host', 'code'] as const;
const format = z.enum(TEXT_FORMATS).optional();
const EntityValue = EntityRefSchema.strict();

export const SETTINGS_FIELD_KINDS = [
  'toggle',
  'choice',
  'choices',
  'text',
  'number',
  'date',
  'texts',
  'secret',
  'file',
  'color',
  'account',
  'entity',
  'app',
  'info',
  'unsupported',
] as const;

export const SettingsFieldSchema = z.preprocess(
  known('kind', SETTINGS_FIELD_KINDS),
  z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('toggle'), ...field, value: z.boolean() }),
    z.strictObject({
      kind: z.literal('choice'),
      ...field,
      value: z.string().nullable(),
      options,
      /** Too many to send: the core asks as the person types. `options` then holds the picked one. */
      search: z.literal(true).optional(),
    }),
    z.strictObject({
      kind: z.literal('choices'),
      ...field,
      value: z.array(z.string()),
      options,
      search: z.literal(true).optional(),
      min: z.int().nonnegative().optional(),
      max: z.int().positive().optional(),
    }),
    z.strictObject({
      kind: z.literal('text'),
      ...field,
      value: z.string().max(SETTINGS_LIMITS.text),
      format,
      /** More than one: a text area this high. */
      lines: z.int().min(1).max(40).optional(),
      minLength: z.int().nonnegative().optional(),
      maxLength: z.int().positive().max(SETTINGS_LIMITS.text).optional(),
    }),
    z.strictObject({
      kind: z.literal('number'),
      ...field,
      /** `bytes`: in bytes; `percent`: 0 to 100; `currency`: in units of `currency`. */
      value: z.number().nullable(),
      min: z.number().optional(),
      max: z.number().optional(),
      step: z.number().positive().optional(),
      approximate: z.literal(true).optional(),
      /** `bytes`, `percent`, `currency`, or a word shown after it. */
      unit: z.string().min(1).max(20).optional(),
      /** ISO 4217, with `unit: "currency"`. */
      currency: z.string().length(3).optional(),
    }),
    z.strictObject({
      kind: z.literal('date'),
      ...field,
      /** `YYYY-MM-DD`, `HH:mm`, or an instant with its offset, after `precision`. */
      value: z.string().nullable(),
      precision: z.enum(['day', 'time', 'datetime']),
      min: z.string().optional(),
      max: z.string().optional(),
    }),
    z.strictObject({
      kind: z.literal('texts'),
      ...field,
      value: z.array(z.string().max(500)).max(1_000),
      format,
      max: z.int().positive().max(1_000).optional(),
    }),
    z.strictObject({
      kind: z.literal('secret'),
      ...field,
      /** Whether one is kept. The secret itself never comes back. */
      set: z.boolean(),
      lastCharacters: z.string().max(6).optional(),
      minLength: z.int().positive().optional(),
    }),
    z.strictObject({
      kind: z.literal('file'),
      ...field,
      /** As the HTML attribute: `.zip,.md`. */
      accept: z.string().max(200).optional(),
      maxBytes: z.int().positive().optional(),
    }),
    z.strictObject({ kind: z.literal('color'), ...field, value: TintSchema.nullable() }),
    z.strictObject({
      kind: z.literal('account'),
      ...field,
      value: z.array(z.uuidv4()).max(100),
      multiple: z.literal(true).optional(),
    }),
    z.strictObject({
      kind: z.literal('entity'),
      ...field,
      type: EntityTypeIdSchema,
      value: z.array(EntityValue).max(100),
      multiple: z.literal(true).optional(),
    }),
    z.strictObject({
      kind: z.literal('app'),
      ...field,
      /**
       * Which apps the core lists, by name, for the account: the writable providers of a type, or
       * the handlers of an action on a kind. An app has no session to ask the core itself.
       */
      from: z.union([
        z.strictObject({ provides: EntityTypeIdSchema }),
        z.strictObject({
          handles: z.strictObject({ type: EntityTypeIdSchema, action: Id, kind: Id }),
        }),
      ]),
      /** An app's id or one of `options`; `null`, or an app that is gone: the core shows the first listed. */
      value: z.string().max(300).nullable(),
      /** The app's own choices ("Download"), listed after the apps. */
      options,
    }),
    z.strictObject({
      kind: z.literal('info'),
      ...field,
      value: Text,
      copyable: z.literal(true).optional(),
    }),
    z.strictObject({ kind: z.literal('unsupported'), id: z.unknown() }),
  ]),
);
export type SettingsField = z.output<typeof SettingsFieldSchema>;

/** What a field sends. A `secret` left alone sends nothing; emptied, `null` (forget it). */
export const SettingsValueSchema = z.union([
  z.null(),
  z.boolean(),
  z.number(),
  z.string().max(SETTINGS_LIMITS.text),
  z.array(z.string().max(500)).max(1_000),
  z.array(EntityValue).max(100),
]);
export type SettingsValue = z.infer<typeof SettingsValueSchema>;
export const SettingsValuesSchema = z.record(SettingsNameSchema, SettingsValueSchema);
export type SettingsValues = z.infer<typeof SettingsValuesSchema>;

// Blocks and actions: they hold one another, hence types written by hand -------------------------

export interface SettingsForm {
  title?: string | undefined;
  text?: string | undefined;
  /** Sections of fields, and notices. */
  blocks: SettingsBlock[];
  /** The button's word. */
  submit: string;
  /** Beside it: "Test the connection". */
  actions?: SettingsAction[] | undefined;
}

export interface SettingsPick {
  id: string;
  title: string;
  description?: string | undefined;
  media?: SettingsMedia | undefined;
  form: SettingsForm;
}

export interface SettingsAction {
  id: string;
  label: string;
  icon?: string | undefined;
  tone?: 'danger' | undefined;
  /** Why it can't be done now. */
  disabled?: string | undefined;
  when?: SettingsWhen | undefined;
  confirm?: { title: string; text?: string | undefined; label: string } | undefined;
  /** The core asks for the account's Ismou password and checks it itself. */
  password?: true | undefined;
  pick?: SettingsPick[] | undefined;
  form?: SettingsForm | undefined;
  to?: SettingsLink | undefined;
  download?: true | undefined;
}

export interface SettingsListItem {
  id: string;
  title: string;
  description?: string | undefined;
  media?: SettingsMedia | undefined;
  status?: SettingsStatus | undefined;
  field?: SettingsField | undefined;
  actions?: SettingsAction[] | undefined;
  to?: SettingsLink | undefined;
  details?: SettingsBlock[] | undefined;
}

export interface SettingsRecord {
  id: string;
  purpose: string;
  status?: SettingsStatus | undefined;
  /** What was found instead, in words. */
  note?: string | undefined;
  parts: { name: string; value: string }[];
}

export type SettingsBlock =
  | {
      block: 'section';
      title?: string | undefined;
      note?: string | undefined;
      fields?: SettingsField[] | undefined;
      blocks?: SettingsBlock[] | undefined;
      actions?: SettingsAction[] | undefined;
      when?: SettingsWhen | undefined;
    }
  | {
      block: 'list';
      id: string;
      title?: string | undefined;
      note?: string | undefined;
      items: SettingsListItem[];
      actions?: SettingsAction[] | undefined;
      empty?: { title: string; text?: string | undefined } | undefined;
      search?: true | undefined;
      filters?: { value: string; label: string }[] | undefined;
      reorder?: true | undefined;
      /** There are more: sent back as `?cursor=`. */
      cursor?: string | undefined;
      when?: SettingsWhen | undefined;
    }
  | {
      block: 'notice';
      tone: SettingsStatus['tone'];
      title: string;
      text?: string | undefined;
      action?: SettingsAction | undefined;
      when?: SettingsWhen | undefined;
    }
  | {
      block: 'records';
      title?: string | undefined;
      records: SettingsRecord[];
      copyAll?: string | undefined;
    }
  | {
      block: 'steps';
      title?: string | undefined;
      steps: { label: string; state: 'done' | 'running' | 'to-come' | 'failed' }[];
    }
  | { block: 'meter'; label: string; value: number; max: number; text: string }
  | {
      block: 'table';
      title?: string | undefined;
      columns: { label: string; align?: 'start' | 'end' | undefined }[];
      rows: string[][];
    }
  | { block: 'text'; text: string; format: 'plain' | 'code' }
  | { block: 'views'; id: string; views: { label: string; blocks: SettingsBlock[] }[] }
  | { block: 'more'; label: string; blocks: SettingsBlock[] }
  | {
      block: 'custom';
      id: string;
      /** A page of the app made to be framed (`settings-frame.ts`). */
      path: string;
      /** What the frame is, for a screen reader. */
      title: string;
      /** A link, where it can't be framed. */
      fallback: { label: string; path: string };
    }
  | { block: 'unsupported' };

export const SETTINGS_BLOCKS = [
  'section',
  'list',
  'notice',
  'records',
  'steps',
  'meter',
  'table',
  'text',
  'views',
  'more',
  'custom',
  'unsupported',
] as const satisfies readonly SettingsBlock['block'][];

const Blocks: z.ZodType<SettingsBlock[]> = z.lazy(() =>
  z.array(SettingsBlockSchema).max(SETTINGS_LIMITS.blocks),
);
const Actions: z.ZodType<SettingsAction[]> = z.lazy(() => z.array(SettingsActionSchema).max(10));

const isFormBlock = (block: SettingsBlock) =>
  block.block === 'section' || block.block === 'notice' || block.block === 'unsupported';

export const SettingsFormSchema: z.ZodType<SettingsForm> = z.strictObject({
  title: Label.optional(),
  text: Text.optional(),
  blocks: Blocks.refine((blocks) => blocks.every(isFormBlock), {
    message: 'A form holds sections and notices.',
  }),
  submit: Label,
  actions: Actions.optional(),
});

export const SettingsActionSchema: z.ZodType<SettingsAction> = z
  .strictObject({
    id: SettingsNameSchema,
    label: Label,
    icon: IconNameSchema.optional(),
    tone: z.literal('danger').optional(),
    disabled: Text.optional(),
    when: SettingsWhenSchema.optional(),
    confirm: z.strictObject({ title: Label, text: Text.optional(), label: Label }).optional(),
    password: z.literal(true).optional(),
    pick: z
      .array(
        z.strictObject({
          id: SettingsNameSchema,
          title: Label,
          description: Text.optional(),
          media: SettingsMediaSchema.optional(),
          form: SettingsFormSchema,
        }),
      )
      .min(1)
      .max(100)
      .optional(),
    form: SettingsFormSchema.optional(),
    to: SettingsLinkSchema.optional(),
    download: z.literal(true).optional(),
  })
  .refine(({ pick, form, to }) => [pick, form, to].filter(Boolean).length <= 1, {
    message: 'An action has a form, choices or a link: one of them.',
  })
  .refine(({ to, confirm, password, download }) => !to || !(confirm || password || download), {
    message: 'A link only leads somewhere.',
  });

export const SettingsListItemSchema: z.ZodType<SettingsListItem> = z
  .strictObject({
    id: Id,
    title: Label,
    description: Text.optional(),
    media: SettingsMediaSchema.optional(),
    status: SettingsStatusSchema.optional(),
    field: SettingsFieldSchema.optional(),
    actions: Actions.optional(),
    to: SettingsLinkSchema.optional(),
    details: Blocks.optional(),
  })
  .refine(({ field, to, details }) => [field, to, details].filter(Boolean).length <= 1, {
    message: 'A row answers to one gesture: a field, a link or details.',
  });

const when = SettingsWhenSchema.optional();
const Fields = z.array(SettingsFieldSchema).max(SETTINGS_LIMITS.fields);

export const SettingsBlockSchema: z.ZodType<SettingsBlock> = z.preprocess(
  known('block', SETTINGS_BLOCKS),
  z.discriminatedUnion('block', [
    z.strictObject({
      block: z.literal('section'),
      title: Label.optional(),
      note: Text.optional(),
      fields: Fields.optional(),
      blocks: Blocks.optional(),
      actions: Actions.optional(),
      when,
    }),
    z.strictObject({
      block: z.literal('list'),
      id: SettingsNameSchema,
      title: Label.optional(),
      note: Text.optional(),
      items: z.array(SettingsListItemSchema).max(SETTINGS_LIMITS.items),
      actions: Actions.optional(),
      empty: z.strictObject({ title: Label, text: Text.optional() }).optional(),
      search: z.literal(true).optional(),
      filters: z
        .array(z.strictObject({ value: Id, label: Label }))
        .min(2)
        .max(10)
        .optional(),
      reorder: z.literal(true).optional(),
      cursor: z.string().min(1).max(500).optional(),
      when,
    }),
    z.strictObject({
      block: z.literal('notice'),
      tone: StatusToneSchema,
      title: Label,
      text: Text.optional(),
      action: z.lazy(() => SettingsActionSchema).optional(),
      when,
    }),
    z.strictObject({
      block: z.literal('records'),
      title: Label.optional(),
      records: z
        .array(
          z.strictObject({
            id: Id,
            purpose: Label,
            status: SettingsStatusSchema.optional(),
            note: Text.optional(),
            parts: z
              .array(z.strictObject({ name: Label, value: z.string().max(4_000) }))
              .min(1)
              .max(6),
          }),
        )
        .max(50),
      /** The text "Copy all" copies. */
      copyAll: z.string().max(50_000).optional(),
    }),
    z.strictObject({
      block: z.literal('steps'),
      title: Label.optional(),
      steps: z
        .array(
          z.strictObject({ label: Label, state: z.enum(['done', 'running', 'to-come', 'failed']) }),
        )
        .min(1)
        .max(20),
    }),
    z.strictObject({
      block: z.literal('meter'),
      label: Label,
      value: z.number().nonnegative(),
      max: z.number().positive(),
      text: Label,
    }),
    z.strictObject({
      block: z.literal('table'),
      title: Label.optional(),
      columns: z
        .array(z.strictObject({ label: Label, align: z.enum(['start', 'end']).optional() }))
        .min(1)
        .max(8),
      rows: z.array(z.array(Text).max(8)).max(200),
    }),
    z.strictObject({
      block: z.literal('text'),
      text: z.string().max(20_000),
      format: z.enum(['plain', 'code']),
    }),
    z.strictObject({
      block: z.literal('views'),
      id: SettingsNameSchema,
      views: z
        .array(z.strictObject({ label: Label, blocks: Blocks }))
        .min(2)
        .max(4),
    }),
    z.strictObject({
      block: z.literal('more'),
      label: Label,
      blocks: Blocks.refine((blocks) => blocks.every(({ block }) => block !== 'more'), {
        message: 'Never one `more` in another.',
      }),
    }),
    z.strictObject({
      block: z.literal('custom'),
      id: SettingsNameSchema,
      path: Path,
      title: Label,
      fallback: z.strictObject({ label: Label, path: Path }),
    }),
    z.strictObject({ block: z.literal('unsupported') }),
  ]),
);

// What the calls carry ---------------------------------------------------------------------------

export const SettingsPageSchema = z.strictObject({
  title: Label,
  description: Text.optional(),
  blocks: Blocks,
  actions: Actions.optional(),
  /** Sent back with a change: a 409 when someone else changed the page meanwhile. */
  revision: z.string().min(1).max(200).optional(),
  /** Read me again after this many seconds, while something settles. */
  refreshAfter: z.int().min(5).max(3_600).optional(),
});
export type SettingsPage = z.infer<typeof SettingsPageSchema>;

export const SettingsEntrySchema = z.strictObject({
  label: Label,
  keywords: z.array(z.string().min(1).max(60)).max(20).optional(),
  page: SettingsNameSchema,
  field: SettingsNameSchema.optional(),
  of: Id.optional(),
});
export type SettingsEntry = z.infer<typeof SettingsEntrySchema>;

export const SettingsOverviewSchema = z.strictObject({
  summary: z.string().max(200),
  attention: SettingsStatusSchema.optional(),
  entries: z.array(SettingsEntrySchema).max(SETTINGS_LIMITS.entries),
});
export type SettingsOverview = z.infer<typeof SettingsOverviewSchema>;

/** An item of a list on the page. */
export const SettingsItemRefSchema = z.strictObject({ list: SettingsNameSchema, item: Id });
export type SettingsItemRef = z.infer<typeof SettingsItemRefSchema>;

export const SettingsPatchSchema = z.strictObject({
  in: SettingsItemRefSchema.optional(),
  values: SettingsValuesSchema,
  revision: z.string().max(200).optional(),
});
export type SettingsPatch = z.infer<typeof SettingsPatchSchema>;

export const SettingsListPageSchema = z.strictObject({
  items: z.array(SettingsListItemSchema).max(SETTINGS_LIMITS.items),
  cursor: z.string().min(1).max(500).optional(),
});
export type SettingsListPage = z.infer<typeof SettingsListPageSchema>;

/** Every item's id, in its new order. */
export const SettingsOrderSchema = z.strictObject({ items: z.array(Id).max(1_000) });

export const SettingsOptionsSchema = z.strictObject({ options });

export const SettingsActionCallSchema = z.strictObject({
  in: SettingsItemRefSchema.optional(),
  pick: SettingsNameSchema.optional(),
  input: SettingsValuesSchema,
});
export type SettingsActionCall = z.infer<typeof SettingsActionCallSchema>;

/** Browser → core only: the core checks the password, and never passes it on. */
export const SettingsBrowserActionCallSchema = SettingsActionCallSchema.extend({
  password: z.string().min(1).max(1_000).optional(),
});

export const SettingsResultSchema = z.strictObject({
  message: Label.optional(),
  /** Offered with the message for eight seconds: run at once, with this input. */
  undo: z.strictObject({ action: SettingsNameSchema, call: SettingsActionCallSchema }).optional(),
  /** Shown once, to copy now. */
  reveal: z
    .strictObject({
      title: Label,
      text: Text.optional(),
      value: z.string().max(10_000),
      /** Beside "Copy": "Send by email". */
      actions: Actions.optional(),
    })
    .optional(),
  form: SettingsFormSchema.optional(),
  goTo: z.strictObject({ page: SettingsNameSchema, of: Id.optional() }).optional(),
  open: Path.optional(),
});
export type SettingsResult = z.infer<typeof SettingsResultSchema>;

// Browser ↔ core -------------------------------------------------------------------------------

/** The same calls under `/api/settings/:appId`, with the core's session. */
export const CORE_SETTINGS_PATHS = {
  index: '/api/settings',
  overview: '/api/settings/:appId/:scope',
  page: '/api/settings/:appId/:scope/pages/:page',
  list: '/api/settings/:appId/:scope/pages/:page/lists/:list',
  listOrder: '/api/settings/:appId/:scope/pages/:page/lists/:list/order',
  options: '/api/settings/:appId/:scope/pages/:page/options/:field',
  action: '/api/settings/:appId/:scope/actions/:action',
} as const;

/** GET `CORE_SETTINGS_PATHS.index`: in the launcher's order. */
export const SettingsAppListSchema = z.object({
  apps: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      iconUrl: z.url(),
      tint: LauncherTintSchema.nullable(),
      place: z.enum(['apps', 'sources']),
      /** The scopes this account may see. */
      scopes: z.partialRecord(
        SettingsScopeSchema,
        z.discriminatedUnion('state', [
          z.object({ state: z.literal('ready'), overview: SettingsOverviewSchema }),
          z.object({ state: z.literal('unreachable') }),
          /** The account never opened it: the app wasn't asked. */
          z.object({ state: z.literal('not-allowed') }),
        ]),
      ),
    }),
  ),
});
export type SettingsAppList = z.infer<typeof SettingsAppListSchema>;

// Reading a page ---------------------------------------------------------------------------------

export type SettingsFieldValues = Readonly<Record<string, SettingsValue | undefined>>;

/** Whether something with this `when` shows, among fields holding `values`. */
export function settingsWhenHolds(
  condition: SettingsWhen | undefined,
  values: SettingsFieldValues,
): boolean {
  if (!condition) return true;
  const holds = ({ field, in: allowed }: z.infer<typeof Condition>) =>
    allowed.some((value) => value === (values[field] ?? null));
  if ('all' in condition) return condition.all.every(holds);
  if ('any' in condition) return condition.any.some(holds);
  return holds(condition);
}
