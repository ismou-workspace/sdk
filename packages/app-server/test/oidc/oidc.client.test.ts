import { APP_PROTOCOL_PATHS, appRedirectUri, coreIssuerUrl } from '@ismou-workspace/contracts';
import { decodeJwt, decodeProtectedHeader } from 'jose';
import { describe, expect, it } from 'vitest';
import { APP_URL, CORE_URL, createTestPlatform, testAccount } from '../support/test-platform.ts';

const issuer = coreIssuerUrl(CORE_URL);

/** A refresh answer of the core, or a refusal. */
function refreshAnswering(status: 200 | 400) {
  const refreshes: URLSearchParams[] = [];
  const refresh = (form: URLSearchParams) => {
    refreshes.push(form);
    return status === 400
      ? undefined
      : {
          access_token: 'next-access-token',
          token_type: 'Bearer',
          expires_in: 3600,
          refresh_token: 'next-refresh-token',
          scope: 'openid notes.note:read notes.note:write',
        };
  };
  return { refresh, refreshes };
}

describe('session refresh', () => {
  it('refreshes an expiring session once, even for concurrent requests', async () => {
    const { refresh, refreshes } = refreshAnswering(200);
    const platform = await createTestPlatform({ refresh });
    const cookie = platform.signIn({ accessTokenExpiresAt: new Date(Date.now() + 1000) });

    const responses = await Promise.all(
      [1, 2, 3].map(() =>
        platform.app.request(APP_PROTOCOL_PATHS.session, { headers: { cookie } }),
      ),
    );

    expect(refreshes).toHaveLength(1);
    expect(refreshes[0]?.get('refresh_token')).toBe('test-refresh-token');
    for (const response of responses) {
      expect(await response.json()).toMatchObject({
        status: 'authenticated',
        account: testAccount,
        permissions: ['notes.note:read', 'notes.note:write'],
      });
    }
  });

  it('drops the session when the core refuses the refresh', async () => {
    const { refresh, refreshes } = refreshAnswering(400);
    const platform = await createTestPlatform({ refresh });
    const cookie = platform.signIn({ accessTokenExpiresAt: new Date(Date.now() - 1) });

    const response = await platform.app.request(APP_PROTOCOL_PATHS.session, {
      headers: { cookie },
    });

    expect(await response.json()).toMatchObject({ status: 'unauthenticated' });
    expect(refreshes).toHaveLength(1);
  });
});

describe('sign-in route', () => {
  it('pushes the request (PAR) with PKCE, state and the manifest scope, signed by the app key', async () => {
    const platform = await createTestPlatform();

    const response = await platform.app.request(`${APP_PROTOCOL_PATHS.signIn}?return_to=/contacts`);

    expect(response.status).toBe(302);
    const location = new URL(response.headers.get('location') ?? '');
    expect(`${location.origin}${location.pathname}`).toBe(`${issuer}/auth`);
    // Only the reference to the pushed request goes through the browser.
    expect(Object.fromEntries(location.searchParams)).toEqual({
      client_id: 'contacts',
      request_uri: expect.stringMatching(/^urn:ietf:params:oauth:request_uri:/),
    });
    const [pushed] = platform.core.state.pushedRequests;
    expect(Object.fromEntries(pushed ?? [])).toMatchObject({
      client_id: 'contacts',
      response_type: 'code',
      redirect_uri: appRedirectUri(APP_URL),
      scope: 'openid account:read notes.note:read notes.note:write',
      code_challenge_method: 'S256',
      state: expect.any(String),
      code_challenge: expect.any(String),
      client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
    });
    // `private_key_jwt`: an assertion the app signed with its key, for the core.
    const assertion = pushed?.get('client_assertion') ?? '';
    expect(decodeProtectedHeader(assertion).alg).toBe('ES256');
    expect(decodeJwt(assertion)).toMatchObject({ iss: 'contacts', sub: 'contacts' });
    expect(response.headers.get('set-cookie')).toMatch(/^ismou_contacts_sign_in=[\w-]+;/);
  });

  it('becomes unenrolled when the core does not know the app', async () => {
    const platform = await createTestPlatform({ enrolled: false });

    const response = await platform.app.request(APP_PROTOCOL_PATHS.signIn);

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(`${APP_URL}/`);
  });
});
