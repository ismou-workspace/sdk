import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { createLogger } from '../src/logger.ts';

function capture() {
  const lines: string[] = [];
  const destination = new Writable({
    write(chunk, _encoding, done) {
      lines.push(String(chunk));
      done();
    },
  });
  return { lines, destination };
}

describe('createLogger', () => {
  it('writes one JSON line carrying the server name', () => {
    const { lines, destination } = capture();
    createLogger({ name: 'contacts-api', destination }).info({ id: 7 }, 'Hello');

    const entry = JSON.parse(lines[0] ?? '');
    expect(entry).toMatchObject({ name: 'contacts-api', id: 7, msg: 'Hello' });
    expect(Number.isNaN(Date.parse(entry.time))).toBe(false);
  });

  it('never writes credentials, at the top or one level down', () => {
    const { lines, destination } = capture();
    createLogger({ name: 'core', destination }).info(
      {
        password: 'p1',
        request: { headers: { authorization: 'Bearer t1', cookie: 'c1', 'set-cookie': 's1' } },
        client: { clientSecret: 'cs1', secret: 'x1' },
      },
      'Logged by hand',
    );

    const written = lines.join('');
    for (const leaked of ['p1', 't1', 'c1', 's1', 'cs1', 'x1']) {
      expect(written).not.toContain(`"${leaked}"`);
      expect(written).not.toContain(`Bearer ${leaked}`);
    }
    expect(written).toContain('[redacted]');
  });

  it('keeps below its level', () => {
    const { lines, destination } = capture();
    createLogger({ name: 'core', level: 'warn', destination }).info('Quiet');
    expect(lines).toEqual([]);
  });
});
