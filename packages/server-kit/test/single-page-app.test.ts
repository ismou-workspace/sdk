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
  it('names its base in every index.html it serves, its root included', async () => {
    const app = appAt('http://app.test');
    for (const path of ['/', '/index.html', '/folders/x']) {
      expect(await (await app.request(path)).text()).toContain('<head><base href="/" />');
    }
  });

  it('lives under the base path of its app', async () => {
    const app = appAt('http://gateway.test/apps/notes');
    for (const path of ['/apps/notes/', '/apps/notes/folders/x']) {
      expect(await (await app.request(path)).text()).toContain('<base href="/apps/notes/" />');
    }
    const asset = await app.request('/apps/notes/assets/app.js');
    expect(asset.status).toBe(200);
    expect(await asset.text()).toBe('console.log(1);');
    expect(await (await app.request('/apps/notes/api/ping')).json()).toEqual({ pong: true });
  });

  it('answers the paths of another HTML entry with it, everything under them included', async () => {
    writeFileSync(join(root, 'embed.html'), '<html><head></head><body>embed</body></html>');
    const app = createApiApp({
      publicUrl: 'http://app.test',
      routes: [],
      webClient: { root, serverPrefixes: ['/api/'], pages: { '/embed': 'embed.html' } },
    });
    for (const path of ['/embed', '/embed/signed-in']) {
      const html = await (await app.request(path)).text();
      expect(html).toContain('<base href="/" />');
      expect(html).toContain('embed</body>');
    }
    for (const path of ['/', '/embedded']) {
      expect(await (await app.request(path)).text()).not.toContain('embed</body>');
    }
    // The raw file is never served as it is.
    expect(await (await app.request('/embed.html')).text()).not.toContain('embed</body>');
  });
});
