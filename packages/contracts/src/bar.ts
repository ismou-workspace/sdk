import { z } from 'zod';
import { AppIdSchema } from './app-protocol.ts';
import type { LauncherEntry } from './core-api.ts';
import { EntityPointerSchema, EntityRefSchema } from './entities.ts';
import { IconNameSchema } from './looks.ts';

/*
 * The bar bridge (see docs/architecture/bar.md): what an app's page (the host) and the core's bar
 * page it frames (the embed) say to each other with `postMessage`. Every message is checked
 * against its schema, within its sizes, and trusted only from the window and origin expected
 * (`embedTrustsHello`, `hostTrusts`).
 */

/** Raised by any change to the messages: each side drops the messages of another version. */
export const BAR_BRIDGE_VERSION = 1;

/** Marks the bridge's messages among whatever else a page posts. */
export const BAR_BRIDGE_CHANNEL = 'ismou-bar';

/** The most each part of a message holds: a page never floods Artemis's context. */
export const BAR_LIMITS = {
  titleLength: 200,
  descriptionLength: 2_000,
  entities: 50,
  actions: 20,
  commands: 20,
  actionDescriptionLength: 500,
  inputSchemaBytes: 8_000,
  valueBytes: 16_000,
  errorLength: 500,
  /** What was typed. */
  textLength: 4_000,
  /** Entities a question is asked about. */
  attachments: 50,
  localResults: 20,
  /** A page answers a local search within this, or it is left out. */
  localSearchMs: 1_500,
} as const;

/** The length in bytes of a value written as JSON (UTF-8). */
export function jsonByteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value) ?? '').length;
}

const withinBytes = (limit: number) => (value: unknown) => jsonByteLength(value) <= limit;

const TitleSchema = z.string().trim().max(BAR_LIMITS.titleLength);

/** A JSON value of at most `valueBytes`: an action's input or output. */
export const BarValueSchema = z.json().refine(withinBytes(BAR_LIMITS.valueBytes), {
  message: `At most ${BAR_LIMITS.valueBytes} bytes of JSON.`,
});

/** An entity the page shows: its reference, the share it is reached through, its title. */
export const PageEntitySchema = EntityRefSchema.extend({
  via: EntityPointerSchema.nullable(),
  title: TitleSchema,
  /** The person picked it (an open event, selected files), rather than only seeing it. */
  selected: z.boolean(),
});

export type PageEntity = z.infer<typeof PageEntitySchema>;

/** An action's name: lowercase words joined by underscores (`show_date`). */
export const PageActionNameSchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]{0,63}$/, 'Expected lowercase words joined by underscores');

/**
 * Something the page does when asked: it changes only what the page shows (navigates within the
 * app, selects, filters, scrolls to). Data changes go through entities, never through an action.
 */
export const PageActionSchema = z.object({
  name: PageActionNameSchema,
  /** What it does, for the model, in English. */
  description: z.string().trim().min(1).max(BAR_LIMITS.actionDescriptionLength),
  /** The JSON Schema of its input. */
  inputSchema: z.record(z.string(), z.json()).refine(withinBytes(BAR_LIMITS.inputSchemaBytes), {
    message: `At most ${BAR_LIMITS.inputSchemaBytes} bytes of JSON Schema.`,
  }),
});

export type PageAction = z.infer<typeof PageActionSchema>;

/** A path of the host app, from its root, its query and fragment allowed. Never `//` first. */
export const HostPathSchema = z
  .string()
  .max(2_000)
  .regex(/^\/(?!\/)[^\s\\]*$/, 'Expected a path from the app root');

/** What the person can do on this page, listed in the bar: "Empty the trash". */
export const PageCommandSchema = z.object({
  name: PageActionNameSchema,
  icon: IconNameSchema,
  /** In the person's language. */
  label: z.string().trim().min(1).max(60),
  keywords: z.array(z.string().trim().min(1).max(30)).max(10),
});

export type PageCommand = z.infer<typeof PageCommandSchema>;

/** What the page shows: its title and description for the model, in English. */
export const PageContextSchema = z.object({
  title: TitleSchema,
  /** What the page shows, in a few short sentences. */
  description: z.string().trim().max(BAR_LIMITS.descriptionLength).optional(),
  entities: z.array(PageEntitySchema).max(BAR_LIMITS.entities),
  actions: z
    .array(PageActionSchema)
    .max(BAR_LIMITS.actions)
    .refine((actions) => new Set(actions.map(({ name }) => name)).size === actions.length, {
      message: 'Two actions share a name.',
    }),
  commands: z
    .array(PageCommandSchema)
    .max(BAR_LIMITS.commands)
    .refine((commands) => new Set(commands.map(({ name }) => name)).size === commands.length, {
      message: 'Two commands share a name.',
    }),
  /** The page answers `local-search`. */
  localSearch: z.boolean(),
});

export type PageContext = z.infer<typeof PageContextSchema>;

/** One run of an action: unique within the embed's page. */
export const ActionCallIdSchema = z.string().min(1).max(100);

const envelope = {
  channel: z.literal(BAR_BRIDGE_CHANNEL),
  version: z.literal(BAR_BRIDGE_VERSION),
};

/** The host app, as the embed names it to the model. */
export const BarHostSchema = z.object({
  appId: AppIdSchema,
  name: z.string().trim().min(1).max(60),
  url: z.url(),
});

export type BarHost = z.infer<typeof BarHostSchema>;

/** How an action or a command went: its output, or why it failed. */
const ActionResultMessageSchema = z.discriminatedUnion('ok', [
  z.object({
    ...envelope,
    type: z.literal('action-result'),
    callId: ActionCallIdSchema,
    ok: z.literal(true),
    output: BarValueSchema,
    /** The trace's words, in the person's language: "Went to 14 October". */
    label: z.string().trim().max(120).optional(),
    /** Another of the page's actions reversing this one: the trace offers Undo while the page is open. */
    undo: z.object({ action: PageActionNameSchema, input: BarValueSchema }).optional(),
  }),
  z.object({
    ...envelope,
    type: z.literal('action-result'),
    callId: ActionCallIdSchema,
    ok: z.literal(false),
    error: z.string().max(BAR_LIMITS.errorLength),
  }),
]);

export const BAR_MODES = ['search', 'ask'] as const;
export type BarMode = (typeof BAR_MODES)[number];

/** Something found by the page itself. The embed shows it, and sends it nowhere. */
export const LocalResultSchema = z.object({
  title: TitleSchema,
  subtitle: TitleSchema.nullable(),
  icon: IconNameSchema,
  /** Where it leads, or the page's command it runs with the text typed. One of them. */
  path: HostPathSchema.optional(),
  command: PageActionNameSchema.optional(),
});
export type LocalResult = z.infer<typeof LocalResultSchema>;

/** Host → embed. */
export const BarHostMessageSchema = z.discriminatedUnion('type', [
  /** The answer to `ready`, posted to the embed's exact origin: who hosts it. */
  z.object({ ...envelope, type: z.literal('hello'), host: BarHostSchema, title: TitleSchema }),
  /** What the page shows, sent again (debounced) whenever it changes. */
  z.object({ ...envelope, type: z.literal('context'), context: PageContextSchema }),
  /**
   * The person opened the bar. The embed fills its field with `text` and focuses it; it never
   * searches elsewhere, asks or runs anything because of `text`: the person presses Enter there.
   */
  z.object({
    ...envelope,
    type: z.literal('open'),
    mode: z.enum(BAR_MODES),
    text: z.string().max(BAR_LIMITS.textLength),
    /** The selection a question is about; the embed reads them through the core, or drops them. */
    attach: z.array(PageEntitySchema).max(BAR_LIMITS.attachments),
  }),
  ActionResultMessageSchema,
  z.object({
    ...envelope,
    type: z.literal('local-results'),
    callId: ActionCallIdSchema,
    /** What the page looks into is locked (Pass): `results` is empty. */
    locked: z.boolean(),
    results: z.array(LocalResultSchema).max(BAR_LIMITS.localResults),
  }),
]);

export type BarHostMessage = z.infer<typeof BarHostMessageSchema>;

/** Embed → host. */
export const BarEmbedMessageSchema = z.discriminatedUnion('type', [
  /** The embed is loaded, to any origin: the host answers `hello` if it frames it. */
  z.object({ ...envelope, type: z.literal('ready') }),
  /** Artemis asks the page to run one of its actions. */
  z.object({
    ...envelope,
    type: z.literal('run-action'),
    callId: ActionCallIdSchema,
    action: PageActionNameSchema,
    input: BarValueSchema,
  }),
  /** The person picked one of the page's commands. */
  z.object({
    ...envelope,
    type: z.literal('run-command'),
    callId: ActionCallIdSchema,
    command: PageActionNameSchema,
    /** What was typed, for a command found by `local-search`. */
    text: z.string().max(BAR_LIMITS.textLength).optional(),
  }),
  z.object({
    ...envelope,
    type: z.literal('local-search'),
    callId: ActionCallIdSchema,
    query: z.string().trim().min(1).max(100),
  }),
  /** Opens a path of the host app, by its router. */
  z.object({ ...envelope, type: z.literal('navigate'), path: HostPathSchema }),
  /** Closed (Escape, a click beside it): the host hides the frame, the focus goes back. */
  z.object({ ...envelope, type: z.literal('close') }),
]);

export type BarEmbedMessage = z.infer<typeof BarEmbedMessageSchema>;

type WithoutEnvelope<Message> = Message extends unknown
  ? Omit<Message, 'channel' | 'version'>
  : never;

/** A message of the bridge, its channel and version added. */
export function barMessage<Message extends BarHostMessage | BarEmbedMessage>(
  message: WithoutEnvelope<Message>,
): Message {
  return {
    channel: BAR_BRIDGE_CHANNEL,
    version: BAR_BRIDGE_VERSION,
    ...message,
  } as Message;
}

/** A message the host posted, or `undefined` for anything else (another version, too large). */
export function parseHostMessage(data: unknown): BarHostMessage | undefined {
  const parsed = BarHostMessageSchema.safeParse(data);
  return parsed.success ? parsed.data : undefined;
}

/** A message the embed posted, or `undefined` for anything else. */
export function parseEmbedMessage(data: unknown): BarEmbedMessage | undefined {
  const parsed = BarEmbedMessageSchema.safeParse(data);
  return parsed.success ? parsed.data : undefined;
}

/** The origin of a URL (`https://drive.example.com`); `undefined` for a malformed one. */
export function originOf(url: string): string | undefined {
  try {
    const { origin } = new URL(url);
    return origin === 'null' ? undefined : origin;
  } catch {
    return undefined;
  }
}

/**
 * Whether the embed trusts a `hello`: it comes from its parent window, from the origin of an app
 * of the launcher, and names that app.
 * The embed then trusts that window and origin only.
 */
export function embedTrustsHello({
  fromParent,
  origin,
  host,
  entries,
}: {
  /** `event.source` is the embed's parent window. */
  fromParent: boolean;
  /** `event.origin`. */
  origin: string;
  host: Pick<BarHost, 'appId'>;
  /** The launcher's entries, as the embed's account sees them. */
  entries: readonly Pick<LauncherEntry, 'id' | 'kind' | 'url'>[];
}): boolean {
  return (
    fromParent &&
    entries.some(
      (entry) => entry.kind === 'app' && entry.id === host.appId && originOf(entry.url) === origin,
    )
  );
}

/**
 * Whether the host trusts a message: it comes from its frame's window, from the embed's origin
 * (that of the launcher's `bar.url`).
 */
export function hostTrusts({
  fromFrame,
  origin,
  barUrl,
}: {
  /** `event.source` is the iframe's `contentWindow`. */
  fromFrame: boolean;
  /** `event.origin`. */
  origin: string;
  barUrl: string;
}): boolean {
  return fromFrame && origin === originOf(barUrl);
}
