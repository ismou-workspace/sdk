import {
  ApiErrorBodySchema,
  CORE_STORAGE_PATHS,
  type FileUploadFields,
  type FileVisibility,
  fillPath,
  type StoredFile,
  StoredFileSchema,
} from '@ismou-workspace/contracts';
import { HTTPException } from 'hono/http-exception';
import type { CoreApiClient } from '../core-api/core-api.client.ts';

/** Refusals of the core that are about the file itself: the app's client sees them as they are. */
const RELAYED_STATUSES = [413, 415, 416] as const;
type RelayedStatus = (typeof RELAYED_STATUSES)[number];

function isRelayedStatus(status: number): status is RelayedStatus {
  return (RELAYED_STATUSES as readonly number[]).includes(status);
}

export interface FileUpload {
  file: Blob;
  visibility: FileVisibility;
}

export interface CoreStorageClientOptions {
  coreUrl: string;
  coreApi: Pick<CoreApiClient, 'asApp'>;
}

/** Public URL of a public file of the core storage. */
export function publicFileUrl(coreUrl: string, fileId: string): string {
  return new URL(fillPath(CORE_STORAGE_PATHS.publicFile, { fileId }), coreUrl).href;
}

/**
 * The app's files on the core storage, managed server to server with the app's own token:
 * files belong to the app, never to an account.
 */
export function createCoreStorageClient({ coreUrl, coreApi }: CoreStorageClientOptions) {
  const fileUrl = (fileId: string) => fillPath(CORE_STORAGE_PATHS.file, { fileId });

  async function refusal(response: Response): Promise<HTTPException> {
    const body = ApiErrorBodySchema.safeParse(await response.json().catch(() => undefined));
    if (isRelayedStatus(response.status)) {
      return new HTTPException(response.status, {
        message: body.success ? body.data.error.message : 'The core storage refused the file.',
      });
    }
    return new HTTPException(502, {
      message: `The core storage refused the request (status ${response.status}).`,
    });
  }

  return {
    /** Kept byte for byte: normalise pictures first (`@ismou-workspace/server-kit/images`). */
    async upload({ file, visibility }: FileUpload): Promise<StoredFile> {
      const fields: FileUploadFields = { visibility };
      const form = new FormData();
      form.set('file', file);
      form.set('visibility', fields.visibility);
      const response = await coreApi.asApp(CORE_STORAGE_PATHS.files, {
        method: 'POST',
        body: form,
      });
      if (!response.ok) throw await refusal(response);
      const parsed = StoredFileSchema.safeParse(await response.json().catch(() => undefined));
      if (!parsed.success) {
        throw new HTTPException(502, { message: 'The core storage did not return the file.' });
      }
      return parsed.data;
    },

    /**
     * The file's content (any visibility), to relay after the app's own checks. With a `range`
     * (the request's `Range` header), the core answers `206` with that part.
     */
    async read(fileId: string, { range }: { range?: string } = {}): Promise<Response> {
      const response = await coreApi.asApp(fileUrl(fileId), {
        method: 'GET',
        headers: { accept: '*/*', ...(range && { range }) },
      });
      if (response.status === 404) throw new HTTPException(404, { message: 'File not found.' });
      if (!response.ok) throw await refusal(response);
      return response;
    },

    /** Deleting a file that is already gone succeeds. */
    async delete(fileId: string): Promise<void> {
      const response = await coreApi.asApp(fileUrl(fileId), { method: 'DELETE' });
      if (!response.ok && response.status !== 404) throw await refusal(response);
    },

    /** Where anyone can display a public file. */
    publicUrl(fileId: string): string {
      return publicFileUrl(coreUrl, fileId);
    },
  };
}

export type CoreStorageClient = ReturnType<typeof createCoreStorageClient>;
