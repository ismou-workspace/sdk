import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { z } from 'zod';
import { IN_MEMORY_DATABASE } from './database.ts';

/** A secret key's length: AES-256's. */
export const SECRET_KEY_BYTES = 32;

/** What starts a sealed value: its format, so a later one can be told apart. */
const SEALED_PREFIX = 'v1.';
const CIPHER = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/**
 * Seals the secrets an app keeps in its database (outside services' keys, their OAuth client
 * secrets and tokens), under the app's secret key: AES-256-GCM, so a sealed value can be neither
 * read nor altered without the key.
 */
export interface SecretBox {
  /** The secret, sealed for the database: `v1.<iv>.<ciphertext>.<tag>`, in base64url. */
  seal(secret: string): string;
  /**
   * The secret a sealed value holds; `undefined` when this key can't open it (sealed under
   * another key, or altered): the secret must then be set again.
   */
  open(sealed: string): string | undefined;
  /** Whether a stored value is sealed: an app's earlier version may have kept it in the clear. */
  isSealed(value: string): boolean;
}

export function createSecretBox(key: Uint8Array): SecretBox {
  if (key.length !== SECRET_KEY_BYTES) {
    throw new Error(`A secret key is ${SECRET_KEY_BYTES} bytes long.`);
  }
  const isSealed = (value: string) => value.startsWith(SEALED_PREFIX);
  return {
    seal(secret) {
      const iv = randomBytes(IV_BYTES);
      const cipher = createCipheriv(CIPHER, key, iv);
      const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
      const parts = [iv, ciphertext, cipher.getAuthTag()].map((part) => part.toString('base64url'));
      return `${SEALED_PREFIX}${parts.join('.')}`;
    },

    open(sealed) {
      if (!isSealed(sealed)) return undefined;
      const parts = sealed.slice(SEALED_PREFIX.length).split('.');
      if (parts.length !== 3) return undefined;
      const [iv, ciphertext, tag] = parts.map((part) => Buffer.from(part, 'base64url'));
      if (iv?.length !== IV_BYTES || tag?.length !== TAG_BYTES || !ciphertext) return undefined;
      try {
        const decipher = createDecipheriv(CIPHER, key, iv);
        decipher.setAuthTag(tag);
        return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
      } catch {
        return undefined;
      }
    },

    isSealed,
  };
}

/** `SECRET_KEY`: a secret key, in base64url (`openssl rand -base64 32 | tr '+/' '-_'`). */
export const secretKeyVariable = () =>
  z
    .string()
    .refine((value) => Buffer.from(value, 'base64url').length === SECRET_KEY_BYTES, {
      message: `A secret key is ${SECRET_KEY_BYTES} bytes, in base64url.`,
    })
    .optional();

export interface SecretKeyOptions {
  /** The app's database (`DATABASE_PATH`): its key file lies beside it. */
  databasePath: string;
  /** `SECRET_KEY`, when the deployment gives one: it takes the key file's place. */
  key?: string;
}

/**
 * The app's secret key, for `createSecretBox`: `SECRET_KEY` when given; otherwise the key file
 * beside the database (`<database>.key`), written at the first start, readable by its owner
 * only; for an in-memory database (tests), one of this process. The key never lies in the
 * database: a copy of the database alone reveals no secret. Losing the key loses the secrets.
 */
export function loadSecretKey({ databasePath, key }: SecretKeyOptions): Uint8Array {
  if (key) return Buffer.from(key, 'base64url');
  if (databasePath === IN_MEMORY_DATABASE) return randomBytes(SECRET_KEY_BYTES);
  const path = `${databasePath}.key`;
  try {
    return Buffer.from(readFileSync(path, 'utf8').trim(), 'base64url');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const created = randomBytes(SECRET_KEY_BYTES);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${created.toString('base64url')}\n`, { mode: 0o600, flag: 'wx' });
  return created;
}
