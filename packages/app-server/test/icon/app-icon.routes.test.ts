import { APP_PROTOCOL_PATHS } from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import { createTestPlatform } from '../support/test-platform.ts';

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle r="4"/></svg>';

describe('icon route', () => {
  it('serves the configured SVG, inert, revalidated on each use', async () => {
    const { app } = await createTestPlatform({ config: { icon: ICON } });

    const response = await app.request(APP_PROTOCOL_PATHS.icon);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');
    // A release's new icon shows at once: no day-long cache under the same address.
    expect(response.headers.get('cache-control')).toBe('public, no-cache');
    expect(response.headers.get('etag')).toBeTruthy();
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(await response.text()).toBe(ICON);
  });

  it('answers 404 for an app without icon', async () => {
    const { app } = await createTestPlatform();

    const response = await app.request(APP_PROTOCOL_PATHS.icon);

    expect(response.status).toBe(404);
  });
});
