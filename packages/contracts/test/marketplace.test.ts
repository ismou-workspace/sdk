import { describe, expect, it } from 'vitest';
import {
  AppPackageSchema,
  AppPackageSourceSchema,
  isLaterVersion,
  platformCompatibility,
} from '../src/marketplace.ts';

describe('AppPackageSchema', () => {
  const valid = {
    id: 'notes',
    name: 'Notes',
    version: '1.0.0',
    icon: 'icon.svg',
    format: 1,
    platform: '0.8.0',
    runtime: 1,
    bundle: { url: 'ismou-notes-1.0.0.tar.gz', sha256: 'a'.repeat(64) },
  };

  it('accepts a package', () => {
    expect(AppPackageSchema.parse(valid)).toEqual(valid);
  });

  it('ignores fields it does not know: a later format may add some', () => {
    expect(AppPackageSchema.parse({ ...valid, image: 'ghcr.io/acme/notes:1.0.0' })).toEqual(valid);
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
    { format: 3 },
    { format: undefined },
    { format: 2 },
    { platform: undefined },
    { platform: '0.8' },
    { version: 'latest' },
  ])('refuses %o', (change) => {
    expect(AppPackageSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});

describe('platformCompatibility', () => {
  it('runs an app on the breaking line it speaks, on a core at least as recent', () => {
    expect(platformCompatibility('1.4.0', '1.4.0')).toBe('compatible');
    expect(platformCompatibility('1.4.0', '1.9.3')).toBe('compatible');
    expect(platformCompatibility('1.4.2', '1.4.0')).toBe('core-outdated');
    expect(platformCompatibility('1.5.0', '1.4.9')).toBe('core-outdated');
    expect(platformCompatibility('2.0.0', '1.9.0')).toBe('core-outdated');
    expect(platformCompatibility('1.9.0', '2.0.0')).toBe('app-outdated');
  });

  it('reads 0.x versions as Cargo does: the minor breaks, the patch adds', () => {
    expect(platformCompatibility('0.11.0', '0.11.4')).toBe('compatible');
    expect(platformCompatibility('0.11.3', '0.11.1')).toBe('core-outdated');
    expect(platformCompatibility('0.11.0', '0.12.0')).toBe('app-outdated');
    expect(platformCompatibility('0.12.0', '0.11.9')).toBe('core-outdated');
    expect(platformCompatibility('0.0.3', '0.0.4')).toBe('app-outdated');
    expect(platformCompatibility('0.0.3', '0.0.3')).toBe('compatible');
  });

  it('ignores prereleases and build metadata', () => {
    expect(platformCompatibility('1.4.0-rc.1', '1.4.0')).toBe('compatible');
    expect(platformCompatibility('1.4.0', '1.4.0+abc')).toBe('compatible');
  });

  it('refuses what is no version', () => {
    expect(platformCompatibility('latest', '1.0.0')).toBe('app-outdated');
  });
});

describe('isLaterVersion', () => {
  it('compares the numbers of two versions', () => {
    expect(isLaterVersion('0.10.0', '0.9.9')).toBe(true);
    expect(isLaterVersion('0.9.9', '0.10.0')).toBe(false);
    expect(isLaterVersion('1.0.0', '1.0.0')).toBe(false);
    expect(isLaterVersion('nope', '1.0.0')).toBe(false);
  });

  it('orders prereleases as SemVer does, below their release', () => {
    expect(isLaterVersion('1.0.0-next.2', '1.0.0-next.1')).toBe(true);
    expect(isLaterVersion('1.0.0-next.10', '1.0.0-next.9')).toBe(true);
    expect(isLaterVersion('1.0.0', '1.0.0-next.9')).toBe(true);
    expect(isLaterVersion('1.0.0-next.1', '1.0.0')).toBe(false);
    expect(isLaterVersion('1.0.0-next.1', '1.0.0-next.1')).toBe(false);
    expect(isLaterVersion('1.0.0-next.1', '0.17.0')).toBe(true);
  });
});

describe('AppPackageSourceSchema', () => {
  it('refuses what the pack tool writes: nobody writes it by hand', () => {
    const source = { id: 'notes', name: 'Notes', version: '1.0.0' };
    expect(AppPackageSourceSchema.parse(source)).toEqual(source);
    expect(AppPackageSourceSchema.safeParse({ ...source, platform: '0.8.0' }).success).toBe(false);
  });
});
