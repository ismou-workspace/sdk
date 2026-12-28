import type { z } from 'zod';

export type FieldErrors<Schema extends z.ZodObject> = Partial<
  Record<keyof z.input<Schema> & string, string>
>;

export type ParseFormResult<Schema extends z.ZodObject> =
  | { success: true; data: z.output<Schema> }
  | { success: false; fieldErrors: FieldErrors<Schema> };

/**
 * Validates form values with a contract schema and keeps one message per field.
 * `messages` replaces the schema's technical messages with sentences fit for a form.
 */
export function parseForm<Schema extends z.ZodObject>(
  schema: Schema,
  values: unknown,
  messages: FieldErrors<Schema> = {},
): ParseFormResult<Schema> {
  const result = schema.safeParse(values);
  if (result.success) return { success: true, data: result.data };

  const fieldErrors: Partial<Record<string, string>> = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? '');
    fieldErrors[field] ??= (messages as Partial<Record<string, string>>)[field] ?? issue.message;
  }
  return { success: false, fieldErrors: fieldErrors as FieldErrors<Schema> };
}
