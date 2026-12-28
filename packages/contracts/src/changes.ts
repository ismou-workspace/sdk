import { z } from 'zod';
import { EntityIdSchema, EntityPointerSchema } from './entities.ts';
import { EntityTypeIdSchema } from './entity-types.ts';

/*
 * Live updates (see docs/architecture/live-updates.md): a provider reports what changed, the core
 * streams thin notices to the pages that may read it, and those pages refetch. A notice names
 * what changed, never its data.
 */

/** Route patterns of live updates on the core. */
export const CORE_CHANGE_PATHS = {
  /**
   * GET → `text/event-stream` of `CHANGE_EVENTS`, for an account's access token (the relay's,
   * `CORE_RELAYED_PATHS`): what that account may read through that app. `Last-Event-ID` resumes
   * after a notice; one the core no longer holds gives a `reset`.
   */
  stream: '/api/changes',
  /** POST `ChangeReport` → 202. App-authenticated (`client_credentials`), CSRF-exempt. */
  reports: '/api/change-reports',
} as const;

/** What a provider reports of an entity. */
export const REPORTED_ENTITY_CHANGES = ['created', 'updated', 'deleted'] as const;
export const ReportedEntityChangeSchema = z.enum(REPORTED_ENTITY_CHANGES);
export type ReportedEntityChange = z.infer<typeof ReportedEntityChangeSchema>;

/** What a notice says of an entity: a reported change, or `access` (a share given or taken). */
export const ENTITY_CHANGES = [...REPORTED_ENTITY_CHANGES, 'access'] as const;
export const EntityChangeSchema = z.enum(ENTITY_CHANGES);
export type EntityChange = z.infer<typeof EntityChangeSchema>;

/** The limits of live updates, the same on both sides. */
export const CHANGE_LIMITS = {
  /** Most changes in one report. */
  reportChanges: 500,
  /** Most entities one change lies within (a move names the chains it left and joined). */
  ancestors: 64,
  /** The core writes a comment this often on a quiet stream: proxies keep it open. */
  heartbeatMs: 25_000,
  /** What the core keeps to resume a stream: this many notices… */
  replayNotices: 2048,
  /** …for this long at most. */
  replayMs: 5 * 60_000,
  /** Most streams open at once for one account through one app: past it, the oldest closes. */
  streamsPerAccountApp: 32,
} as const;

/**
 * Query keys a topic can't take: the roots the platform's own queries use. A topic is the first
 * element of the query keys it refreshes.
 */
export const RESERVED_TOPICS = [
  'app-session',
  'directory',
  'entities',
  'entity-sharing',
  'entity-types',
  'given-shares',
  'launcher',
  'usage',
] as const;

/**
 * A topic: data of an app's own (its labels, its preferences), not entities. Lowercase
 * kebab-case, the root of the query keys of that data in the app's web client.
 */
export const LiveTopicSchema = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,39}$/, 'Expected a lowercase kebab-case topic')
  .refine((topic) => !(RESERVED_TOPICS as readonly string[]).includes(topic), {
    message: 'This topic is the platform’s own.',
  });

export type LiveTopic = z.infer<typeof LiveTopicSchema>;

/**
 * An entity of the reporting app changed. `id: null`: some entities of the type, too many to
 * name (a folder emptied, a mailbox's emails marked read), within `ancestors`. `ancestors`: the
 * entities it lies within, nearest first, at the same provider and owner; whoever holds a share
 * on one of them hears of it.
 */
export const EntityChangeReportSchema = z.object({
  kind: z.literal('entity'),
  type: EntityTypeIdSchema,
  ownerId: z.string().min(1).max(64),
  id: EntityIdSchema.nullable(),
  change: ReportedEntityChangeSchema,
  ancestors: z.array(EntityPointerSchema).max(CHANGE_LIMITS.ancestors),
});

export type EntityChangeReport = z.infer<typeof EntityChangeReportSchema>;

/** A topic of the reporting app changed for an account: its own pages refresh it. */
export const TopicChangeReportSchema = z.object({
  kind: z.literal('topic'),
  /** `null`: every account using the app (settings for all, what administrators share). */
  accountId: z.string().min(1).max(64).nullable(),
  topic: LiveTopicSchema,
});

export type TopicChangeReport = z.infer<typeof TopicChangeReportSchema>;

/** Body of an app reporting what changed. */
export const ChangeReportSchema = z.object({
  changes: z
    .array(z.discriminatedUnion('kind', [EntityChangeReportSchema, TopicChangeReportSchema]))
    .min(1)
    .max(CHANGE_LIMITS.reportChanges),
});

export type ChangeReport = z.infer<typeof ChangeReportSchema>;

/** The events of the stream (their SSE `event:`), each with an `id:` to resume after. */
export const CHANGE_EVENTS = {
  /** `EntityNotice`: an entity the account reaches changed. */
  entity: 'entity',
  /** `TopicNotice`: a topic of the app changed for the account. */
  topic: 'topic',
  /** `PlatformNotice`: the platform changed (apps, the account). */
  platform: 'platform',
  /** `{}`: notices may have been missed; whatever is shown is to be read again. */
  reset: 'reset',
  /** `NotificationNotice`. The core's own pages hear them all, an app's page its app's only. */
  notification: 'notification',
} as const;

export const EntityNoticeSchema = z.object({
  type: EntityTypeIdSchema,
  providerId: z.string().min(1),
  ownerId: z.string().min(1),
  /** `null`: some entities of the type (see `EntityChangeReport`). */
  id: EntityIdSchema.nullable(),
  change: EntityChangeSchema,
});

export type EntityNotice = z.infer<typeof EntityNoticeSchema>;

export const TopicNoticeSchema = z.object({ topic: LiveTopicSchema });

export type TopicNotice = z.infer<typeof TopicNoticeSchema>;

/**
 * `apps`: the apps changed (enrolled, updated, revoked, reordered): entity types and the
 * launcher. `account`: the account changed (its profile, its preferences).
 */
export const PLATFORM_NOTICE_SCOPES = ['apps', 'account'] as const;

export const PlatformNoticeSchema = z.object({ scope: z.enum(PLATFORM_NOTICE_SCOPES) });

export type PlatformNotice = z.infer<typeof PlatformNoticeSchema>;
