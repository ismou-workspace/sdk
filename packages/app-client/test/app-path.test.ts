import { afterEach, describe, expect, it } from 'vitest';
import { appBasePath, appPath } from '../src/transport/app-path.ts';

function setBase(href: string | null) {
  document.head.querySelector('base')?.remove();
  if (href === null) return;
  const base = document.createElement('base');
  base.setAttribute('href', href);
  document.head.append(base);
}

afterEach(() => setBase(null));

describe('app paths', () => {
  it('are served at the root without a <base>', () => {
    expect(appBasePath()).toBe('');
    expect(appPath('/api/files')).toBe('/api/files');
  });

  it('go under the base path, whose trailing slash is dropped', () => {
    setBase('/apps/drive/');

    expect(appBasePath()).toBe('/apps/drive');
    expect(appPath('/api/files')).toBe('/apps/drive/api/files');
  });

  it('keep a path already under the base, a URL and a protocol-relative address as they are', () => {
    setBase('/apps/drive/');

    expect(appPath('/apps/drive/api/files')).toBe('/apps/drive/api/files');
    expect(appPath('/apps/drive')).toBe('/apps/drive');
    expect(appPath('https://core.test/api')).toBe('https://core.test/api');
    expect(appPath('//evil.test/api')).toBe('//evil.test/api');
  });

  it('do not mistake a path merely starting with the base’s letters for one under it', () => {
    setBase('/apps/drive');

    expect(appPath('/apps/drivers')).toBe('/apps/drive/apps/drivers');
  });
});
