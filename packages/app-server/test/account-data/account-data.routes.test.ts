import { APP_PROTOCOL_PATHS, EXPORT_CONTENT_TYPE } from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import type { AccountData } from '../../src/account-data/account-data.routes.ts';
import { createTestPlatform, testAccount } from '../support/test-platform.ts';

async function createAccountDataTest(accountData: AccountData) {
  const test = await createTestPlatform({ accountData });
  const call = async (path: string, kind: 'usage' | 'export' | 'trash', method = 'GET') =>
    test.app.request(path, {
      method,
      headers: {
        authorization: `Bearer ${await test.core.accountDataToken({ accountId: testAccount.id, kind })}`,
      },
    });
  return { ...test, call };
}

const file = (path: string, content: string, size = content.length) => ({
  path,
  modifiedAt: new Date(0),
  size,
  content,
});

describe('account data routes', () => {
  it('answer for the account of the token, and are declared in the manifest', async () => {
    const asked: string[] = [];
    const { call, app } = await createAccountDataTest({
      usage: async (accountId) => {
        asked.push(accountId);
        return { bytes: 10, trashBytes: 2 };
      },
      emptyTrash: async () => ({ items: 1, bytes: 2 }),
    });

    expect(await (await call(APP_PROTOCOL_PATHS.usage, 'usage')).json()).toEqual({
      bytes: 10,
      trashBytes: 2,
    });
    expect(await (await call(APP_PROTOCOL_PATHS.emptyTrash, 'trash', 'POST')).json()).toEqual({
      items: 1,
      bytes: 2,
    });
    expect(asked).toEqual([testAccount.id]);
    const manifest = await (await app.request(APP_PROTOCOL_PATHS.manifest)).json();
    expect(manifest).toMatchObject({ accountData: ['usage', 'trash'] });
  });

  it('export a tar of the files, stopped when the core leaves', async () => {
    let stopped = false;
    const { call } = await createAccountDataTest({
      async *export() {
        try {
          yield file('notes/a.md', 'hello');
          yield file('notes/b.md', 'x'.repeat(100_000));
        } finally {
          stopped = true;
        }
      },
    });

    const whole = await call(APP_PROTOCOL_PATHS.export, 'export');
    expect(whole.headers.get('content-type')).toBe(EXPORT_CONTENT_TYPE);
    expect(whole.headers.get('cache-control')).toBe('no-store');
    const tar = Buffer.from(await whole.arrayBuffer());
    expect(tar.includes('notes/a.md')).toBe(true);
    expect(tar.length % 512).toBe(0);

    stopped = false;
    const reader = (await call(APP_PROTOCOL_PATHS.export, 'export')).body?.getReader();
    await reader?.read();
    await reader?.cancel();
    expect(stopped).toBe(true);
  });

  it('cut the export short when a file fails', async () => {
    const { call } = await createAccountDataTest({
      async *export() {
        yield file('a', 'hello', 9);
      },
    });

    const response = await call(APP_PROTOCOL_PATHS.export, 'export');

    await expect(response.arrayBuffer()).rejects.toThrow('is not of the size it gave');
  });
});
