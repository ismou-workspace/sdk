import { describe, expect, it } from 'vitest';
import {
  AppTokenClaimsSchema,
  NativeClientManifestSchema,
  NativeRedirectUriSchema,
} from '../src/native-clients.ts';

describe('native redirect URIs', () => {
  it('are private-use schemes in reverse domain order, with a single-slash path', () => {
    for (const uri of ['net.ismou.drive:/oauth', 'com.example.app:/', 'org.example.x-y:/a/b']) {
      expect(NativeRedirectUriSchema.safeParse(uri).success, uri).toBe(true);
    }
  });

  it('refuses web addresses, schemes without a domain and authorities', () => {
    for (const uri of [
      'https://example.com/callback',
      'http://127.0.0.1/callback',
      'ismou:/oauth',
      'net.ismou.drive://oauth',
      'App.Ismou.Drive:/oauth',
      'net.ismou.drive:oauth',
    ]) {
      expect(NativeRedirectUriSchema.safeParse(uri).success, uri).toBe(false);
    }
  });
});

describe('native client manifests', () => {
  const manifest = {
    kind: 'native',
    id: 'ismou-mobile',
    name: 'Ismou mobile',
    permissions: ['drive.item:read', 'directory:read'],
    redirectUris: ['net.ismou.drive:/oauth'],
  };

  it('accept what a native client declares', () => {
    expect(NativeClientManifestSchema.parse(manifest)).toEqual(manifest);
    const callingApps = { ...manifest, apps: ['artemis'] };
    expect(NativeClientManifestSchema.parse(callingApps)).toEqual(callingApps);
  });

  it('refuse administration permissions, unknown keys and an empty redirect list', () => {
    for (const invalid of [
      { ...manifest, permissions: ['admin:apps:write'] },
      { ...manifest, url: 'https://example.com' },
      { ...manifest, redirectUris: [] },
      { ...manifest, kind: 'app' },
      { ...manifest, apps: ['Not an app'] },
    ]) {
      expect(NativeClientManifestSchema.safeParse(invalid).success).toBe(false);
    }
  });
});

describe('app token claims', () => {
  const claims = {
    sub: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
    email: 'ada@example.com',
    name: 'Ada',
    avatar_seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f',
    scope: 'account:read',
    client_id: 'ismou-mobile',
  };

  it("are the account's claims, its scope and the native client", () => {
    expect(AppTokenClaimsSchema.parse(claims)).toEqual(claims);
    const { client_id: _clientId, ...withoutClient } = claims;
    expect(AppTokenClaimsSchema.safeParse(withoutClient).success).toBe(false);
  });
});
