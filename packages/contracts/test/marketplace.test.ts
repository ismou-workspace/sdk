import { describe, expect, it } from 'vitest';
import {
  AppPackageSchema,
  InvalidRepositoryUrlError,
  installedAppUrl,
  isPatchRelease,
  repositoryFilesUrl,
  repositoryFileUrl,
  supportsSubdomainApps,
} from '../src/marketplace.ts';

describe('repositoryFilesUrl', () => {
  it('reads a GitHub repository from its default branch', () => {
    expect(repositoryFilesUrl('https://github.com/acme/notes')).toBe(
      'https://raw.githubusercontent.com/acme/notes/HEAD/',
    );
    expect(repositoryFilesUrl('https://github.com/acme/notes.git/')).toBe(
      'https://raw.githubusercontent.com/acme/notes/HEAD/',
    );
  });

  it('reads a folder of a GitHub repository at a branch', () => {
    expect(
      repositoryFileUrl('https://github.com/acme/ismou/tree/main/apps/drive', 'icon.svg'),
    ).toBe('https://raw.githubusercontent.com/acme/ismou/main/apps/drive/icon.svg');
  });

  it('reads any other address as the folder holding the files', () => {
    expect(repositoryFileUrl('https://apps.example.com/notes', 'ismou-app.json')).toBe(
      'https://apps.example.com/notes/ismou-app.json',
    );
  });

  it.each([
    'not a url',
    'ftp://example.com/x',
    'https://github.com/acme',
    'https://github.com/acme/notes/blob/main',
    'https://example.com/x?y=1',
  ])('refuses %s', (url) => {
    expect(() => repositoryFilesUrl(url)).toThrow(InvalidRepositoryUrlError);
  });
});

describe('installedAppUrl', () => {
  it('puts each app under a path of the core origin', () => {
    expect(installedAppUrl('https://ismou.example.com', 'drive')).toBe(
      'https://ismou.example.com/apps/drive',
    );
  });

  it('or on a subdomain of its host, port included', () => {
    expect(installedAppUrl('https://ismou.example.com', 'drive', 'subdomain')).toBe(
      'https://drive.ismou.example.com',
    );
    expect(installedAppUrl('http://localhost:4000', 'drive', 'subdomain')).toBe(
      'http://drive.localhost:4000',
    );
  });
});

describe('supportsSubdomainApps', () => {
  it('refuses IP addresses', () => {
    expect(supportsSubdomainApps('https://ismou.example.com')).toBe(true);
    expect(supportsSubdomainApps('http://127.0.0.1:4000')).toBe(false);
    expect(supportsSubdomainApps('http://[::1]:4000')).toBe(false);
  });
});

describe('AppPackageSchema', () => {
  const valid = {
    id: 'notes',
    name: 'Notes',
    version: '1.0.0',
    icon: 'icon.svg',
    runtime: 1,
    bundle: { url: 'ismou-notes-1.0.0.tar.gz', sha256: 'a'.repeat(64) },
  };

  it('accepts a package', () => {
    expect(AppPackageSchema.parse(valid)).toEqual(valid);
  });

  it('accepts a bundle elsewhere', () => {
    const bundle = { url: 'https://example.com/notes.tar.gz', sha256: 'b'.repeat(64) };
    expect(AppPackageSchema.parse({ ...valid, bundle }).bundle).toEqual(bundle);
  });

  it.each([
    { icon: '../secret.svg' },
    { icon: '/etc/icon.svg' },
    { icon: 'icon.png' },
    { bundle: { url: '../notes.tar.gz', sha256: 'a'.repeat(64) } },
    { bundle: { url: 'notes.tar.gz', sha256: 'XYZ' } },
    { runtime: 0 },
    { image: 'ghcr.io/acme/notes:1.0.0' },
  ])('refuses %o', (change) => {
    expect(AppPackageSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});

describe('isPatchRelease', () => {
  it('takes a higher patch of the same major and minor only', () => {
    expect(isPatchRelease('0.7.0', '0.7.1')).toBe(true);
    expect(isPatchRelease('1.2.9', '1.2.10')).toBe(true);
    expect(isPatchRelease('0.7.1', '0.7.1')).toBe(false);
    expect(isPatchRelease('0.7.2', '0.7.1')).toBe(false);
    expect(isPatchRelease('0.7.1', '0.8.0')).toBe(false);
    expect(isPatchRelease('0.7.1', '1.7.2')).toBe(false);
    expect(isPatchRelease('0.7.1', '0.7.2-beta.1')).toBe(false);
  });
});
