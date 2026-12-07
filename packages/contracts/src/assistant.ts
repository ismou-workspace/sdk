import { z } from 'zod';
import { AppIdSchema } from './app-protocol.ts';
import type { LauncherEntry } from './core-api.ts';
import { EntityPointerSchema, EntityRefSchema } from './entities.ts';

/*
 * The assistant bridge (see docs/architecture/assistant.md): what an app's page (the host) and
 * the assistant's page it frames (the embed) say to each other with `postMessage`. The host tells
 * what the page shows and runs the page's actions; the embed asks for them. Every message is
 * checked against its schema, within its sizes, and trusted only from the window and origin
 * expected (`embedTrustsHello`, `hostTrusts`).
 */

/** Raised by any change to the messages; each side drops messages of another version. */
export const ASSISTANT_BRIDGE_VERSION = 1;

/** Marks the bridge's messages among whatever else a page posts. */
export const ASSISTANT_BRIDGE_CHANNEL = 'ismou-assistant';

/** The most each part of a message holds: a page never floods the assistant's context. */
export const ASSISTANT_LIMITS = {
  /** A page's or an entity's title. */
  titleLength: 200,
  /** What a page says of itself, for the model. */
  descriptionLength: 2_000,
  /** Entities a page shows or has selected. */
  entities: 50,
  /** Actions a page offers. */
  actions: 20,
  actionDescriptionLength: 500,
  /** An action's input schema, as JSON. */
  inputSchemaBytes: 8_000,
  /** An action's input, or its output, as JSON. */
  valueBytes: 16_000,
  /** Why an action failed. */
  errorLength: 500,
  /** The height the embed asks for, in CSS pixels. */
  frameHeight: 2_000,
} as const;

/**
 * The query parameter the dock adds to the embed's URL: the app's primary colour (its
 * `data-primary`, a palette colour's name), which the embed draws with. The embed takes only a
 * palette colour's name from it.
 */
export const ASSISTANT_EMBED_COLOR_PARAM = 'color';

/** The length in bytes of a value written as JSON (UTF-8). */
export function jsonByteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value) ?? '').length;
}

const withinBytes = (limit: number) => (value: unknown) => jsonByteLength(value) <= limit;

const TitleSchema = z.string().trim().max(ASSISTANT_LIMITS.titleLength);

/** A JSON value of at most `valueBytes`: an action's input or output. */
export const AssistantValueSchema = z.json().refine(withinBytes(ASSISTANT_LIMITS.valueBytes), {
  message: `At most ${ASSISTANT_LIMITS.valueBytes} bytes of JSON.`,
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
  description: z.string().trim().min(1).max(ASSISTANT_LIMITS.actionDescriptionLength),
  /** The JSON Schema of its input. */
  inputSchema: z
    .record(z.string(), z.json())
    .refine(withinBytes(ASSISTANT_LIMITS.inputSchemaBytes), {
      message: `At most ${ASSISTANT_LIMITS.inputSchemaBytes} bytes of JSON Schema.`,
    }),
});

export type PageAction = z.infer<typeof PageActionSchema>;

/** What the page shows, for the assistant: written for the model, in English. */
export const PageContextSchema = z.object({
  title: TitleSchema,
  /** What the page shows, in a few short sentences. */
  description: z.string().trim().max(ASSISTANT_LIMITS.descriptionLength).optional(),
  entities: z.array(PageEntitySchema).max(ASSISTANT_LIMITS.entities),
  actions: z
    .array(PageActionSchema)
    .max(ASSISTANT_LIMITS.actions)
    .refine((actions) => new Set(actions.map(({ name }) => name)).size === actions.length, {
      message: 'Two actions share a name.',
    }),
});

export type PageContext = z.infer<typeof PageContextSchema>;

/** One run of an action: unique within the embed's page. */
export const ActionCallIdSchema = z.string().min(1).max(100);

const envelope = {
  channel: z.literal(ASSISTANT_BRIDGE_CHANNEL),
  version: z.literal(ASSISTANT_BRIDGE_VERSION),
};

/** The host app, as the embed names it to the model. */
export const AssistantHostSchema = z.object({
  appId: AppIdSchema,
  name: z.string().trim().min(1).max(60),
  url: z.url(),
});

export type AssistantHost = z.infer<typeof AssistantHostSchema>;

/** How an action the embed asked for went: its output, or why it failed. */
const ActionResultMessageSchema = z.discriminatedUnion('ok', [
  z.object({
    ...envelope,
    type: z.literal('action-result'),
    callId: ActionCallIdSchema,
    ok: z.literal(true),
    output: AssistantValueSchema,
  }),
  z.object({
    ...envelope,
    type: z.literal('action-result'),
    callId: ActionCallIdSchema,
    ok: z.literal(false),
    error: z.string().max(ASSISTANT_LIMITS.errorLength),
  }),
]);

/** Host → embed. */
export const AssistantHostMessageSchema = z.discriminatedUnion('type', [
  /** The answer to `ready`, posted to the embed's exact origin: who hosts it. */
  z.object({
    ...envelope,
    type: z.literal('hello'),
    host: AssistantHostSchema,
    title: TitleSchema,
  }),
  /** What the page shows, sent again (debounced) whenever it changes. */
  z.object({ ...envelope, type: z.literal('context'), context: PageContextSchema }),
  ActionResultMessageSchema,
  /** The person asked for the assistant (its shortcut): the embed focuses its composer. */
  z.object({ ...envelope, type: z.literal('focus') }),
]);

export type AssistantHostMessage = z.infer<typeof AssistantHostMessageSchema>;

/** Embed → host. */
export const AssistantEmbedMessageSchema = z.discriminatedUnion('type', [
  /** The embed is loaded, to any origin: the host answers `hello` if it frames it. */
  z.object({ ...envelope, type: z.literal('ready') }),
  /** The assistant asks the page to run one of its actions. */
  z.object({
    ...envelope,
    type: z.literal('run-action'),
    callId: ActionCallIdSchema,
    action: PageActionNameSchema,
    input: AssistantValueSchema,
  }),
  /**
   * How tall the embed's content is: the dock sizes its frame to it, so it covers nothing more
   * of the page. Sent again on each change.
   */
  z.object({
    ...envelope,
    type: z.literal('size'),
    height: z.int().min(0).max(ASSISTANT_LIMITS.frameHeight),
  }),
  /** Escape, or the assistant's shortcut, inside the frame: the focus goes back to the page. */
  z.object({ ...envelope, type: z.literal('close') }),
]);

export type AssistantEmbedMessage = z.infer<typeof AssistantEmbedMessageSchema>;

type WithoutEnvelope<Message> = Message extends unknown
  ? Omit<Message, 'channel' | 'version'>
  : never;

/** A message of the bridge, its channel and version added. */
export function assistantMessage<Message extends AssistantHostMessage | AssistantEmbedMessage>(
  message: WithoutEnvelope<Message>,
): Message {
  return {
    channel: ASSISTANT_BRIDGE_CHANNEL,
    version: ASSISTANT_BRIDGE_VERSION,
    ...message,
  } as Message;
}

/** A message the host posted, or `undefined` for anything else (another version, too large). */
export function parseHostMessage(data: unknown): AssistantHostMessage | undefined {
  const parsed = AssistantHostMessageSchema.safeParse(data);
  return parsed.success ? parsed.data : undefined;
}

/** A message the embed posted, or `undefined` for anything else. */
export function parseEmbedMessage(data: unknown): AssistantEmbedMessage | undefined {
  const parsed = AssistantEmbedMessageSchema.safeParse(data);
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
 * of the launcher, and names that app (several apps may share an origin, each under its path).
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
  host: Pick<AssistantHost, 'appId'>;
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
 * (that of the launcher's `assistant.embedUrl`).
 */
export function hostTrusts({
  fromFrame,
  origin,
  embedUrl,
}: {
  /** `event.source` is the iframe's `contentWindow`. */
  fromFrame: boolean;
  /** `event.origin`. */
  origin: string;
  embedUrl: string;
}): boolean {
  return fromFrame && origin === originOf(embedUrl);
}
