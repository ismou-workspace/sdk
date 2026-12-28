import { z } from 'zod';

/*
 * Core storage: every file belongs to an app (its OIDC client), never to a person. Apps manage
 * their files server to server, authenticated with their client credentials (HTTP Basic).
 * Who may see a private file is the owning app's business, enforced by its own server.
 * The storage only keeps files: what they are (types, pictures, sizes of images) is the apps'
 * business. It keeps the declared content type to serve them back, inert.
 */

/**
 * - `public`: anyone holding its unguessable URL can display it (avatars, images shown across
 *   apps). Served sandboxed and `nosniff`: content can show, never run as the core;
 * - `private`: only the owning app's server can read it, and relays it after its own checks.
 */
export const FILE_VISIBILITIES = ['public', 'private'] as const;
export const FileVisibilitySchema = z.enum(FILE_VISIBILITIES);
export type FileVisibility = z.infer<typeof FileVisibilitySchema>;

/** Largest file the core storage keeps. */
export const MAX_STORED_FILE_BYTES = 50 * 1024 * 1024;

export const StoredFileSchema = z.object({
  id: z.uuidv4(),
  visibility: FileVisibilitySchema,
  contentType: z.string(),
  size: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  /** Set for public files only. */
  publicUrl: z.url().nullable(),
});

export type StoredFile = z.infer<typeof StoredFileSchema>;

/** Multipart form fields of an upload (besides the `file` part). */
export const FileUploadFieldsSchema = z.object({
  visibility: FileVisibilitySchema,
});

export type FileUploadFields = z.input<typeof FileUploadFieldsSchema>;

/** Route patterns of the core storage. Fill `:params` with `fillPath`. */
export const CORE_STORAGE_PATHS = {
  /** POST multipart (`file` + `FileUploadFields`) → 201 `StoredFile`. App-authenticated. */
  files: '/api/storage/files',
  /** GET → the content (owning app only, any visibility); DELETE → 204. App-authenticated. */
  file: '/api/storage/files/:fileId',
  /** GET → the content of a PUBLIC file, for any origin. Long-lived cache. */
  publicFile: '/files/:fileId',
} as const;
