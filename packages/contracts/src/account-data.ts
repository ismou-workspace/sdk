import { z } from 'zod';

/* What the core asks each app of the data it keeps for one account. */

export const ACCOUNT_DATA_KINDS = ['usage', 'export', 'trash'] as const;
export const AccountDataKindSchema = z.enum(ACCOUNT_DATA_KINDS);
export type AccountDataKind = z.infer<typeof AccountDataKindSchema>;

/** The JWT `typ` of the tokens the core signs for these calls: one minute, one kind each. */
export const ACCOUNT_DATA_TOKEN_TYPE = 'ismou-account-data+jwt';
export const AccountDataTokenClaimsSchema = z.object({
  sub: z.string().min(1),
  scope: AccountDataKindSchema,
});

const Bytes = z.int().nonnegative();

/** GET `usage`: what the account owns there, its trash included in `bytes`. */
export const UsageAnswerSchema = z.object({ bytes: Bytes, trashBytes: Bytes });
export type UsageAnswer = z.infer<typeof UsageAnswerSchema>;

/** POST `emptyTrash`: what was deleted for good. */
export const TrashEmptiedSchema = z.object({ items: z.int().nonnegative(), bytes: Bytes });
export type TrashEmptied = z.infer<typeof TrashEmptiedSchema>;

/** GET `export` answers a tar stream (POSIX pax). */
export const EXPORT_CONTENT_TYPE = 'application/x-tar';
