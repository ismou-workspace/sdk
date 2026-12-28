import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IN_MEMORY_DATABASE } from '../src/database.ts';
import {
  createSecretBox,
  loadSecretKey,
  SECRET_KEY_BYTES,
  secretKeyVariable,
} from '../src/secret-box.ts';

const key = () => randomBytes(SECRET_KEY_BYTES);

describe('a secret box', () => {
  it('seals a secret that only its key opens', () => {
    const box = createSecretBox(key());
    const sealed = box.seal('sk-ant-secret');

    expect(sealed).toMatch(/^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(sealed).not.toContain('secret');
    expect(box.seal('sk-ant-secret')).not.toBe(sealed);
    expect(box.isSealed(sealed)).toBe(true);
    expect(box.open(sealed)).toBe('sk-ant-secret');
    expect(createSecretBox(key()).open(sealed)).toBeUndefined();
  });

  it('opens nothing altered, nor a value in the clear', () => {
    const box = createSecretBox(key());
    const [version, iv, ciphertext, tag] = box.seal('secret').split('.');
    const flipped = `${ciphertext?.at(0) === 'A' ? 'B' : 'A'}${ciphertext?.slice(1)}`;

    expect(box.open([version, iv, flipped, tag].join('.'))).toBeUndefined();
    expect(box.open([version, iv, ciphertext].join('.'))).toBeUndefined();
    expect(box.isSealed('secret')).toBe(false);
    expect(box.open('secret')).toBeUndefined();
  });

  it('takes a key of 32 bytes only', () => {
    expect(() => createSecretBox(randomBytes(16))).toThrow();
  });
});

describe("an app's secret key", () => {
  it('is written beside the database at the first start, then read', () => {
    const databasePath = join(mkdtempSync(join(tmpdir(), 'ismou-secrets-')), 'data', 'app.db');

    const first = loadSecretKey({ databasePath });
    const stored = readFileSync(`${databasePath}.key`, 'utf8').trim();

    expect(Buffer.from(stored, 'base64url')).toEqual(Buffer.from(first));
    expect(Buffer.from(loadSecretKey({ databasePath }))).toEqual(Buffer.from(first));
  });

  it('is SECRET_KEY when given, and one of the process for an in-memory database', () => {
    const given = key().toString('base64url');

    expect(Buffer.from(loadSecretKey({ databasePath: '/nowhere/app.db', key: given }))).toEqual(
      Buffer.from(given, 'base64url'),
    );
    expect(loadSecretKey({ databasePath: IN_MEMORY_DATABASE })).toHaveLength(SECRET_KEY_BYTES);
    expect(secretKeyVariable().safeParse(given).success).toBe(true);
    expect(secretKeyVariable().safeParse('short').success).toBe(false);
  });
});
