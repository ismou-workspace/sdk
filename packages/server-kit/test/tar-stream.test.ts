import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { type ExportFile, tarStream } from '../src/tar-stream.ts';

const folder = mkdtempSync(join(tmpdir(), 'ismou-tar-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const modifiedAt = new Date('2026-03-04T05:06:07Z');

async function* of(...files: ExportFile[]) {
  yield* files;
}

async function tar(files: AsyncIterable<ExportFile>) {
  const chunks: Uint8Array[] = [];
  for await (const chunk of tarStream(files)) chunks.push(chunk);
  return Buffer.concat(chunks);
}

describe('tarStream', () => {
  it('writes an archive GNU tar reads, long and accented names included', async () => {
    const long = `Notes/${'a very long folder name/'.repeat(6)}note.md`;
    const accented = 'Pièces jointes/Été à Noël — 漢字.txt';
    async function* pieces() {
      yield new TextEncoder().encode('one ');
      yield new TextEncoder().encode('two');
    }
    const archive = join(folder, 'export.tar');
    writeFileSync(
      archive,
      await tar(
        of(
          { path: long, modifiedAt, size: 5, content: 'hello' },
          { path: accented, modifiedAt, size: 7, content: pieces() },
          { path: 'empty', modifiedAt, size: 0, content: new Uint8Array() },
        ),
      ),
    );

    execFileSync('tar', ['-xf', archive, '-C', folder]);

    expect(readFileSync(join(folder, long), 'utf8')).toBe('hello');
    expect(readFileSync(join(folder, accented), 'utf8')).toBe('one two');
    expect(readFileSync(join(folder, 'empty'), 'utf8')).toBe('');
    expect(statSync(join(folder, long)).mtime).toEqual(modifiedAt);
  });

  it.each(['/etc/passwd', 'a/../../b', 'a\\b', 'a\nb', ''])('refuses the path %j', async (path) => {
    await expect(tar(of({ path, modifiedAt, size: 0, content: '' }))).rejects.toThrow(
      'is not a path of an export',
    );
  });

  it.each([2, 9])('fails on a file that says it is of %i bytes and is not', async (size) => {
    await expect(tar(of({ path: 'a', modifiedAt, size, content: 'hello' }))).rejects.toThrow(
      'is not of the size it gave',
    );
  });
});
