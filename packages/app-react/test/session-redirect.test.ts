import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  DEFAULT_PREFERENCES,
} from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import { sessionRedirectUrl } from '../src/session-redirect.ts';

const location = {
  origin: 'http://contacts.test',
  pathname: '/contacts',
  search: '?search=ada',
};

describe('sessionRedirectUrl', () => {
  it('keeps an unenrolled app here: it shows its manifest', () => {
    const unenrolled: AppSessionState = {
      status: 'unenrolled',
      coreUrl: 'http://core.test',
      manifest: {
        id: 'contacts',
        name: 'Contacts',
        permissions: ['account:read'],
        url: 'http://contacts.test',
        types: [],
        provides: {},
        accountData: [],
        jwks: {
          keys: [{ kty: 'EC', crv: 'P-256', x: 'x', y: 'y', kid: 'key', alg: 'ES256', use: 'sig' }],
        },
      },
    };

    expect(sessionRedirectUrl(unenrolled, location)).toBeNull();
  });

  it('signs in and comes back to the current page', () => {
    const url = sessionRedirectUrl(
      { status: 'unauthenticated', signInUrl: APP_PROTOCOL_PATHS.signIn },
      location,
    );

    expect(url).toBe(
      `http://contacts.test${APP_PROTOCOL_PATHS.signIn}?return_to=%2Fcontacts%3Fsearch%3Dada`,
    );
  });

  it('stays put once authenticated', () => {
    const session: AppSessionState = {
      status: 'authenticated',
      appId: 'contacts',
      account: {
        id: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
        email: 'ada@example.com',
        name: 'Ada',
        avatar: { kind: 'generated', seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f' },
      },
      permissions: [],
      preferences: DEFAULT_PREFERENCES,
      administrator: false,
      coreUrl: 'http://core.test/',
    };

    expect(sessionRedirectUrl(session, location)).toBeNull();
  });
});
