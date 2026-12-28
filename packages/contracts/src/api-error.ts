import { z } from 'zod';
import { ToolEffectSchema } from './entity-tools.ts';

/** Body of every non-2xx JSON response across platform APIs. */
export const ApiErrorBodySchema = z.object({
  error: z.object({
    message: z.string(),
    /** 422: by field id, what is wrong with its value, in the person's language. */
    fields: z.record(z.string(), z.string()).optional(),
    /** 409 of a tool: the call does more than its tool declares; ask, then confirm. */
    needs: ToolEffectSchema.optional(),
  }),
});

export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;
