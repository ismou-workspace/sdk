import { z } from 'zod';
import { AccountSchema } from './entities/account.entity.ts';

/*
 * The activity log: who did what, from which app. Kept by the core, read by administrators
 * (`admin:logs:read`). Apps report their own events server to server, with their
 * `client_credentials` access token, like the storage.
 */

/** Severity of an event, from the least to the most severe. */
export const ACTIVITY_LEVELS = ['info', 'warn', 'error'] as const;
export const ActivityLevelSchema = z.enum(ACTIVITY_LEVELS);
export type ActivityLevel = z.infer<typeof ActivityLevelSchema>;

/** `level` itself and every more severe level (a `level` filter is a minimum). */
export function activityLevelsFrom(level: ActivityLevel): ActivityLevel[] {
  return ACTIVITY_LEVELS.slice(ACTIVITY_LEVELS.indexOf(level));
}

/**
 * Action format: `<namespace>:<event>`, lowercase kebab-case, the event in the past tense
 * (`account:signed-in`, `contacts:contact-created`). Failures say so (`account:sign-in-failed`).
 */
const ACTION_PATTERN = /^[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$/;

export const ActivityActionSchema = z
  .string()
  .max(80)
  .regex(ACTION_PATTERN, 'Expected `<namespace>:<event>` in lowercase kebab-case');

/** The namespace of an action: the core's own (`account`...) or the app's (`contacts`). */
export function activityNamespace(action: string): string {
  return action.slice(0, action.indexOf(':'));
}

/**
 * Namespaces of the core's own events. Apps never report in them: an app reports in the
 * namespaces of the entity types it provides (`contacts:*` for `contacts.contact`).
 */
export const CORE_ACTIVITY_NAMESPACES = [
  'account',
  'admin',
  'app',
  'directory',
  'entity',
  'storage',
] as const;

export function isCoreActivityNamespace(namespace: string): boolean {
  return (CORE_ACTIVITY_NAMESPACES as readonly string[]).includes(namespace);
}

/**
 * The actions known to the platform, translated for display. Apps may report other actions of
 * their namespace: they are shown raw until added here.
 */
export const ACTIVITY_ACTIONS = [
  'account:registered',
  'account:signed-in',
  'account:sign-in-failed',
  'account:signed-out',
  'account:profile-updated',
  'account:password-changed',
  'account:deleted',
  'admin:permissions-changed',
  'app:enrolled',
  'app:updated',
  'app:update-pending',
  'app:update-approved',
  'app:update-declined',
  'app:revoked',
  'app:consented',
  'app:consent-denied',
  'app:reordered',
  'app:installed',
  'app:uninstalled',
  'admin:repository-added',
  'admin:repository-updated',
  'admin:repository-removed',
  'admin:marketplace-updated',
  'admin:core-updated',
  'admin:sign-up-updated',
  'admin:invitation-created',
  'admin:invitation-revoked',
  'entity:shared',
  'entity:unshared',
  'storage:file-uploaded',
  'storage:file-deleted',
  'contacts:contact-created',
  'contacts:contact-deleted',
  'drive:file-uploaded',
  'drive:item-deleted',
  'drive:item-copied',
  'mail:mailbox-created',
  'mail:mailbox-deleted',
  'mail:mailbox-linked',
  'mail:mailbox-unlinked',
  'mail:message-sent',
  'mail:delivery-failed',
  'mail:domain-added',
  'mail:domain-verified',
  'mail:domain-degraded',
  'mail:domain-removed',
  'notes:note-created',
  'notes:note-trashed',
  'notes:note-restored',
  'notes:note-deleted',
] as const;

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export function isActivityAction(value: string): value is ActivityAction {
  return (ACTIVITY_ACTIONS as readonly string[]).includes(value);
}

/** Largest serialized `details` the core keeps for one event. */
export const ACTIVITY_DETAILS_MAX_LENGTH = 2048;

/** Small context of an event (ids, changed fields...). Never secrets nor passwords. */
export const ActivityDetailsSchema = z
  .record(z.string(), z.json())
  .refine((details) => JSON.stringify(details).length <= ACTIVITY_DETAILS_MAX_LENGTH, {
    message: `Details must not exceed ${ACTIVITY_DETAILS_MAX_LENGTH} characters once serialized.`,
  });

export type ActivityDetails = z.infer<typeof ActivityDetailsSchema>;

/** Body of an app reporting one of its own events. */
export const ActivityReportSchema = z.object({
  level: ActivityLevelSchema,
  action: ActivityActionSchema,
  /** The account that acted, when there is one. */
  accountId: z.uuidv4().nullable().optional(),
  details: ActivityDetailsSchema.optional(),
});

export type ActivityReport = z.input<typeof ActivityReportSchema>;

/** The app an event came from, for display. */
export const ActivityAppSchema = z.object({
  id: z.string(),
  name: z.string(),
  iconUrl: z.url(),
});

export type ActivityApp = z.infer<typeof ActivityAppSchema>;

/**
 * One event, with its account and app resolved for display. Ids are kept after a deletion:
 * `accountId` (or `appId`) set with `account` (or `app`) `null` means it no longer exists.
 */
export const ActivityEventSchema = z.object({
  id: z.uuidv4(),
  occurredAt: z.iso.datetime(),
  level: ActivityLevelSchema,
  action: z.string(),
  details: z.record(z.string(), z.json()),
  accountId: z.string().nullable(),
  account: AccountSchema.nullable(),
  /** `null`: the core itself. */
  appId: z.string().nullable(),
  app: ActivityAppSchema.nullable(),
});

export type ActivityEvent = z.infer<typeof ActivityEventSchema>;

/** Newest first. `nextCursor` fetches the older events, `null` at the end. */
export const ActivityEventPageSchema = z.object({
  events: z.array(ActivityEventSchema),
  nextCursor: z.string().nullable(),
});

export type ActivityEventPage = z.infer<typeof ActivityEventPageSchema>;

export const ACTIVITY_PAGE_SIZE = 50;

/** `appId` value selecting the events of the core itself. */
export const ACTIVITY_CORE_APP_ID = 'core';

/** Query string of `GET CORE_ACTIVITY_PATHS.events`. Every filter is optional. */
export const ActivityEventQuerySchema = z.object({
  accountId: z.uuidv4().optional(),
  /** An enrolled app's id, or `ACTIVITY_CORE_APP_ID`. */
  appId: z.string().min(1).max(64).optional(),
  /** Minimum level: `warn` returns warnings and errors. */
  level: ActivityLevelSchema.optional(),
  action: ActivityActionSchema.optional(),
  /** Inclusive bounds. */
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  /** `nextCursor` of the previous page. */
  cursor: z.string().min(1).max(200).optional(),
});

export type ActivityEventQuery = z.infer<typeof ActivityEventQuerySchema>;

/** The query string `ActivityEventQuerySchema` parses (without `?`). */
export function formatActivityEventQuery(query: ActivityEventQuery): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) params.set(name, value);
  }
  return params.toString();
}

/** Route patterns of the activity log on the core. */
export const CORE_ACTIVITY_PATHS = {
  /** GET `ActivityEventQuery` → `ActivityEventPage` (`admin:logs:read`). */
  events: '/api/activity-events',
  /** POST `ActivityReport` → 204. App-authenticated (HTTP Basic), CSRF-exempt. */
  reports: '/api/activity-reports',
} as const;
