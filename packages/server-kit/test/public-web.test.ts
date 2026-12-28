import { createServer, type Server } from 'node:http';
import type { AddressInfo, LookupFunction } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isPublicAddress } from '../src/public-address.ts';
import { fetchFromPublicWeb, PUBLIC_IMAGE_TYPES, PublicWebError } from '../src/public-web.ts';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let server: Server;
let port: number;
/** What the site was sent by `POST`. */
const posted: { url: string | undefined; type: string | undefined; body: string }[] = [];

/** Every name is this machine: the test site stands for one of the web. */
const loopbackLookup: LookupFunction = (_hostname, options, callback) => {
  if ((options as { all?: boolean }).all) {
    (
      callback as unknown as (error: null, addresses: { address: string; family: number }[]) => void
    )(null, [{ address: '127.0.0.1', family: 4 }]);
  } else callback(null, '127.0.0.1', 4);
};

beforeAll(async () => {
  server = createServer(async (request, response) => {
    if (request.method === 'POST') {
      let body = '';
      for await (const chunk of request) body += chunk;
      posted.push({ url: request.url, type: request.headers['content-type'], body });
      response.writeHead(
        request.url === '/moved' ? 302 : 204,
        request.url === '/moved' ? { location: '/done' } : {},
      );
      response.end();
      return;
    }
    switch (request.url) {
      case '/icon.png':
        response.writeHead(200, { 'content-type': 'image/png' });
        response.end(PNG);
        return;
      case '/moved':
        response.writeHead(302, { location: '/icon.png' });
        response.end();
        return;
      case '/loop':
        response.writeHead(302, { location: '/loop' });
        response.end();
        return;
      case '/page':
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        response.end('<html></html>');
        return;
      case '/large':
        response.writeHead(200, { 'content-type': 'image/png' });
        response.end(Buffer.alloc(4096));
        return;
      default:
        response.writeHead(404);
        response.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

const image = {
  accept: 'image/*',
  contentTypes: PUBLIC_IMAGE_TYPES,
  maxBytes: 1024,
  client: 'Test',
};
const site = (path: string) => `http://site.example:${port}${path}`;

describe('the public web', () => {
  it('gives what was asked, following redirects', async () => {
    const found = await fetchFromPublicWeb(site('/moved'), { ...image, lookup: loopbackLookup });
    expect(found.contentType).toBe('image/png');
    expect(found.body).toEqual(PNG);
    expect(found.url.pathname).toBe('/icon.png');
  });

  it('refuses other types, larger answers, errors and endless redirects', async () => {
    for (const path of ['/page', '/large', '/missing', '/loop']) {
      await expect(
        fetchFromPublicWeb(site(path), { ...image, lookup: loopbackLookup }),
        path,
      ).rejects.toMatchObject({ name: 'PublicWebError', answered: true });
    }
  });

  it('follows no redirect when told not to', async () => {
    await expect(
      fetchFromPublicWeb(site('/moved'), { ...image, maxRedirects: 0, lookup: loopbackLookup }),
    ).rejects.toMatchObject({ answered: true, message: 'Too many redirects.' });
  });

  it('posts a form, succeeds on any 2xx, and never sends it again elsewhere', async () => {
    const unsubscribe = {
      method: 'POST' as const,
      body: new URLSearchParams({ 'List-Unsubscribe': 'One-Click' }),
      accept: '*/*',
      maxBytes: 1024,
      client: 'Test',
      lookup: loopbackLookup,
    };

    await fetchFromPublicWeb(site('/done'), unsubscribe);
    await expect(fetchFromPublicWeb(site('/moved'), unsubscribe)).rejects.toMatchObject({
      answered: true,
    });

    const sent = {
      type: 'application/x-www-form-urlencoded',
      body: 'List-Unsubscribe=One-Click',
    };
    expect(posted).toEqual([
      { url: '/done', ...sent },
      { url: '/moved', ...sent },
    ]);
  });

  it('tells a site that was not reached from one that answered', async () => {
    await expect(
      fetchFromPublicWeb(`http://site.example:1/icon.png`, { ...image, lookup: loopbackLookup }),
    ).rejects.toMatchObject({ name: 'PublicWebError', answered: false });
  });

  it("never reaches the server's own network", async () => {
    for (const address of [
      `http://127.0.0.1:${port}/icon.png`,
      `http://[::1]:${port}/icon.png`,
      `http://localhost:${port}/icon.png`,
      'http://10.0.0.1/icon.png',
      'http://169.254.169.254/latest/meta-data',
      'file:///etc/passwd',
      'http://user:secret@example.com/',
    ]) {
      await expect(fetchFromPublicWeb(address, image), address).rejects.toBeInstanceOf(
        PublicWebError,
      );
    }
    expect(isPublicAddress('93.184.215.14')).toBe(true);
    expect(isPublicAddress('192.168.1.1')).toBe(false);
    expect(isPublicAddress('::ffff:127.0.0.1')).toBe(false);
  });
});
