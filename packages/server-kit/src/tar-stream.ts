/*
 * A tar (POSIX pax) written as it is read, for the export of an account's data: nothing is held in
 * memory or written to disk.
 */

/** A file of an export: its path under the app's folder, `/` between names. */
export interface ExportFile {
  path: string;
  modifiedAt: Date;
  /** In bytes; exactly what `content` gives. */
  size: number;
  content: Uint8Array | string | AsyncIterable<Uint8Array>;
}

const BLOCK = 512;
const MAX_OCTAL_SIZE = 0o77777777777;
const encoder = new TextEncoder();

/** `NN key=value\n`, NN counting its own digits (POSIX pax). */
function paxRecord(key: string, value: string): string {
  const rest = ` ${key}=${value}\n`;
  const length = encoder.encode(rest).length;
  let total = length;
  while (String(total).length + length !== total) total = String(total).length + length;
  return `${total}${rest}`;
}

function header(name: string, size: number, modifiedAt: Date, type: 'x' | '0'): Uint8Array {
  const block = new Uint8Array(BLOCK);
  const write = (text: string, at: number, length: number) =>
    block.set(encoder.encode(text).subarray(0, length), at);
  const octal = (value: number, length: number) => value.toString(8).padStart(length - 1, '0');
  write(name, 0, 100);
  write(octal(0o644, 8), 100, 8);
  write(octal(0, 8), 108, 8);
  write(octal(0, 8), 116, 8);
  // Past 8 GiB the field is full: the pax record holds the size.
  write(octal(Math.min(size, MAX_OCTAL_SIZE), 12), 124, 12);
  write(octal(Math.max(0, Math.floor(modifiedAt.getTime() / 1000)), 12), 136, 12);
  write('        ', 148, 8);
  write(type, 156, 1);
  write('ustar\u000000', 257, 8);
  const sum = block.reduce((total, byte) => total + byte, 0);
  write(`${octal(sum, 7)}\0 `, 148, 8);
  return block;
}

const padding = (size: number) => new Uint8Array((BLOCK - (size % BLOCK)) % BLOCK);

/** A path that would write outside the folder it is read into, or draws over a terminal. */
function checkPath(path: string): void {
  const unsafe =
    path === '' ||
    path.startsWith('/') ||
    path.includes('\\') ||
    path.split('/').includes('..') ||
    /\p{Cc}/u.test(path);
  if (unsafe) throw new Error(`${JSON.stringify(path)} is not a path of an export.`);
}

function chunksOf(
  content: ExportFile['content'],
): Iterable<Uint8Array> | AsyncIterable<Uint8Array> {
  if (typeof content === 'string') return [encoder.encode(content)];
  return content instanceof Uint8Array ? [content] : content;
}

/**
 * The tar of these files, one at a time. Fails on a path leading outside, and on a file that isn't
 * of its size: whoever reads it finds it cut short.
 */
export async function* tarStream(files: AsyncIterable<ExportFile>): AsyncGenerator<Uint8Array> {
  for await (const { path, modifiedAt, size, content } of files) {
    checkPath(path);
    const pax = encoder.encode(paxRecord('path', path) + paxRecord('size', String(size)));
    yield header('pax', pax.length, modifiedAt, 'x');
    yield pax;
    yield padding(pax.length);
    // What a reader without pax shows: the record above holds the real name.
    yield header(path.replace(/[^\x20-\x7e]/g, '_'), size, modifiedAt, '0');
    let sent = 0;
    for await (const chunk of chunksOf(content)) {
      sent += chunk.length;
      if (sent > size) break;
      yield chunk;
    }
    if (sent !== size) throw new Error(`"${path}" is not of the size it gave.`);
    yield padding(size);
  }
  yield new Uint8Array(BLOCK * 2);
}
