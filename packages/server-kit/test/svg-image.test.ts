import { describe, expect, it } from 'vitest';
import { createApiApp } from '../src/api-app.ts';
import { createSvgImageRoutes } from '../src/svg-image.ts';

const CIRCLE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle r="4"/></svg>';
const SQUARE =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="4"/></svg>';

const appServing = (images: Record<string, string>) =>
  createApiApp({
    publicUrl: 'http://app.test',
    routes: [
      createSvgImageRoutes({ path: '/icons/:file', find: ({ file }) => images[file ?? ''] }),
    ],
  });

describe('SVG images', () => {
  it('serves them inert, revalidated on each use', async () => {
    const response = await appServing({ 'circle.svg': CIRCLE }).request('/icons/circle.svg');

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('public, no-cache');
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(response.headers.get('etag')).toBeTruthy();
    expect(await response.text()).toBe(CIRCLE);
  });

  it('answers 304 while the image is the same, and the new one once it changed', async () => {
    const before = await appServing({ 'icon.svg': CIRCLE }).request('/icons/icon.svg');
    const tag = before.headers.get('etag') ?? '';

    const same = await appServing({ 'icon.svg': CIRCLE }).request('/icons/icon.svg', {
      headers: { 'if-none-match': tag },
    });
    expect(same.status).toBe(304);
    expect(same.headers.get('cache-control')).toBe('public, no-cache');

    const changed = await appServing({ 'icon.svg': SQUARE }).request('/icons/icon.svg', {
      headers: { 'if-none-match': tag },
    });
    expect(changed.status).toBe(200);
    expect(await changed.text()).toBe(SQUARE);
  });

  it('answers 404 for an image it has not', async () => {
    const response = await appServing({}).request('/icons/missing.svg');

    expect(response.status).toBe(404);
  });
});
