import { z } from 'zod';
import { AppAddressSchema, AppIdSchema } from './app-protocol.ts';
import { EntityRefSchema } from './entities.ts';
import type { Locale } from './preferences.ts';

export const NOTIFICATION_IMPORTANCES = ['important', 'normal'] as const;

const NotificationTextSchema = z.strictObject({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().max(300),
});

/**
 * Each language of the platform, by name: `satisfies` fails until a new one has its entry.
 * English is required, the others may be left out.
 */
const NotificationMessagesSchema = z.strictObject({
  en: NotificationTextSchema,
  fr: NotificationTextSchema.optional(),
} satisfies Record<Locale, z.ZodType>);

/** `POST CORE_API_PATHS.notifications`, by an app as itself → 202. */
export const NotificationInputSchema = z.strictObject({
  accountId: z.uuidv4(),
  level: z.enum(NOTIFICATION_IMPORTANCES),
  /** The core picks the account's language: the app needn't know it. English at least. */
  messages: NotificationMessagesSchema,
  /** Where it leads, in the app. Left out: its home. */
  path: AppAddressSchema.optional(),
  /** Posted again with the same tag, it replaces the first. */
  tag: z.string().min(1).max(300).optional(),
  /** What it is about: the core answers 404 when the account can't read it (any more). */
  entity: EntityRefSchema.optional(),
});
export type NotificationInput = z.input<typeof NotificationInputSchema>;

/** `CHANGE_EVENTS.notification`: to the core's own pages all of them, to an app's its own only. */
export const NotificationNoticeSchema = z.object({
  id: z.string().min(1),
  appId: AppIdSchema,
  appName: z.string(),
  iconUrl: z.url(),
  level: z.enum(NOTIFICATION_IMPORTANCES),
  title: z.string(),
  body: z.string(),
  url: z.url(),
  createdAt: z.iso.datetime(),
});
export type NotificationNotice = z.infer<typeof NotificationNoticeSchema>;
