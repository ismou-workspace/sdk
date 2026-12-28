import { InvalidAppUrlError, normalizeAppUrl } from '@ismou-workspace/contracts';
import { z } from 'zod';

/** Validates environment variables once at startup and fails fast with a readable report. */
export function parseEnvironment<Schema extends z.ZodType>(
  schema: Schema,
  source: Record<string, string | undefined> = process.env,
): z.output<Schema> {
  const result = schema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/** `PORT`-like variable. */
export const portVariable = (defaultPort: number) =>
  z.coerce.number().int().min(1).max(65_535).default(defaultPort);

/**
 * `WEB_ROOT`: the built web client the server serves, `defaultPath` unless set. Empty means none:
 * in development Vite serves the client, and a leftover build would show stale pages.
 */
export const webRootVariable = (defaultPath: string) =>
  z
    .string()
    .default(defaultPath)
    .transform((value) => value || undefined);

/** Absolute http(s) URL without trailing slash. */
export const originVariable = () =>
  z.url({ protocol: /^https?$/ }).transform((value) => new URL(value).origin);

/** An app's public URL, its own origin: a path is refused (`normalizeAppUrl`). */
export const appUrlVariable = () =>
  z.string().transform((value, context) => {
    try {
      return normalizeAppUrl(value);
    } catch (error) {
      if (!(error instanceof InvalidAppUrlError)) throw error;
      context.addIssue({ code: 'custom', message: error.message });
      return z.NEVER;
    }
  });
