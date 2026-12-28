import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Hono } from 'hono';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApiApp } from '../src/api-app.ts';

let root: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'ismou-spa-'));
  mkdirSync(join(root, 'assets'));
  writeFileSync(
    join(root, 'index.html'),
    '<!doctype html><html><head><script src="./assets/app.js"></script></head><body></body></html>',
  );
  writeFileSync(join(root, 'assets', 'app.js'), 'console.log(1);');
});

const appAt = (publicUrl: string) =>
  createApiApp({
    publicUrl,
    routes: [new Hono().get('/api/ping', (context) => context.json({ pong: true }))],
    webClient: { root, serverPrefixes: ['/api/'] },
  });

describe('the web client', () => {
  it('serves index.html on every route, and the built files as they are', async () => {
    const app = appAt('http://notes.test');
    for (const path of ['/', '/index.html', '/folders/x']) {
      expect(await (await app.request(path)).text()).toContain('src="./assets/app.js"');
    }
    const asset = await app.request('/assets/app.js');
    expect(await asset.text()).toBe('console.log(1);');
    expect(asset.headers.get('cache-control')).toContain('immutable');
    expect(await (await app.request('/api/ping')).json()).toEqual({ pong: true });
  });

  it('answers the paths of another HTML entry with it, everything under them included', async () => {
    writeFileSync(join(root, 'embed.html'), '<html><head></head><body>embed</body></html>');
    const app = createApiApp({
      publicUrl: 'http://app.test',
      routes: [],
      webClient: { root, serverPrefixes: ['/api/'], pages: { '/embed': 'embed.html' } },
    });
    for (const path of ['/embed', '/embed/signed-in']) {
      expect(await (await app.request(path)).text()).toContain('embed</body>');
    }
    for (const path of ['/', '/embedded']) {
      expect(await (await app.request(path)).text()).not.toContain('embed</body>');
    }
    // The raw file is never served as it is.
    expect(await (await app.request('/embed.html')).text()).not.toContain('embed</body>');
  });
});
