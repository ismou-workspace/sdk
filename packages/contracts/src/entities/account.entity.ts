import { z } from 'zod';
import { AvatarSchema } from './avatar.entity.ts';

/** Identity of a person on the platform, as every app sees it. */
export const AccountSchema = z.object({
  id: z.uuidv4(),
  email: z.email(),
  name: z.string().min(1).max(120),
  avatar: AvatarSchema,
});

export type Account = z.infer<typeof AccountSchema>;
