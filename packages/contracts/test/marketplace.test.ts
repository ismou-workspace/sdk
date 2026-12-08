import { describe, expect, it } from 'vitest';
import {
  AppPackageSchema,
  coreCompatibility,
  InvalidRepositoryUrlError,
  installedAppUrl,
  isLaterVersion,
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
    core: '0.11.0',
    format: 2,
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
    { format: 1 },
    { format: undefined },
    { core: undefined },
    { core: '0.11' },
    { version: 'latest' },
    { image: 'ghcr.io/acme/notes:1.0.0' },
  ])('refuses %o', (change) => {
    expect(AppPackageSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});

describe('coreCompatibility', () => {
  it('runs an app on the breaking line it was built for, from its version on', () => {
    expect(coreCompatibility('1.4.0', '1.4.0')).toBe('compatible');
    expect(coreCompatibility('1.4.0', '1.9.3')).toBe('compatible');
    expect(coreCompatibility('1.4.2', '1.4.0')).toBe('core-outdated');
    expect(coreCompatibility('1.5.0', '1.4.9')).toBe('core-outdated');
    expect(coreCompatibility('2.0.0', '1.9.0')).toBe('core-outdated');
    expect(coreCompatibility('1.9.0', '2.0.0')).toBe('app-outdated');
  });

  it('reads 0.x versions as Cargo does: the minor breaks, the patch adds', () => {
    expect(coreCompatibility('0.11.0', '0.11.4')).toBe('compatible');
    expect(coreCompatibility('0.11.3', '0.11.1')).toBe('core-outdated');
    expect(coreCompatibility('0.11.0', '0.12.0')).toBe('app-outdated');
    expect(coreCompatibility('0.12.0', '0.11.9')).toBe('core-outdated');
    expect(coreCompatibility('0.0.3', '0.0.4')).toBe('app-outdated');
    expect(coreCompatibility('0.0.3', '0.0.3')).toBe('compatible');
  });

  it('ignores prereleases and build metadata', () => {
    expect(coreCompatibility('1.4.0-rc.1', '1.4.0')).toBe('compatible');
    expect(coreCompatibility('1.4.0', '1.4.0+abc')).toBe('compatible');
  });

  it('refuses what is no version', () => {
    expect(coreCompatibility('latest', '1.0.0')).toBe('app-outdated');
  });
});

describe('isLaterVersion', () => {
  it('compares the numbers of two versions', () => {
    expect(isLaterVersion('0.10.0', '0.9.9')).toBe(true);
    expect(isLaterVersion('0.9.9', '0.10.0')).toBe(false);
    expect(isLaterVersion('1.0.0', '1.0.0')).toBe(false);
    expect(isLaterVersion('nope', '1.0.0')).toBe(false);
  });
});
