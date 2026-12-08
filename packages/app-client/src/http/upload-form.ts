import { ApiErrorBodySchema } from '@ismou-workspace/contracts';
import type { z } from 'zod';
import { appTransport, type UploadRequest } from '../transport/app-transport.ts';
import { ApiError, UnexpectedResponseError } from './fetch-json.ts';

export type UploadOptions = UploadRequest;

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * POSTs a multipart form and validates the JSON answer with a contract schema, like `fetchJson`,
 * reporting how much of the body was sent (`AppTransport.upload`).
 */
export async function uploadForm<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  form: FormData,
  options: UploadOptions = {},
): Promise<z.output<Schema>> {
  const { status, text } = await appTransport().upload(path, form, options);
  if (status === 0) {
    throw new ApiError(0, 'The upload failed: check your connection and try again.');
  }
  const body = parseJson(text);
  if (status < 200 || status >= 300) {
    const error = ApiErrorBodySchema.safeParse(body);
    throw new ApiError(
      status,
      error.success ? error.data.error.message : `Request failed with status ${status}.`,
    );
  }
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  console.error(`Unexpected response from ${path}`, parsed.error.issues);
  throw new UnexpectedResponseError(path);
}
