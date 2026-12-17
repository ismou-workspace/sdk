import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useFavicon } from '../../src/layout/use-favicon.ts';

let link: HTMLLinkElement;

beforeEach(() => {
  link = document.createElement('link');
  link.rel = 'icon';
  link.setAttribute('href', '/app.svg');
  document.head.append(link);
});

afterEach(() => link.remove());

describe('useFavicon', () => {
  it('shows its icon while mounted, then the page’s own again', () => {
    const { rerender, unmount } = renderHook(({ href }) => useFavicon(href), {
      initialProps: { href: '/doc.svg' },
    });
    expect(link.getAttribute('href')).toBe('/doc.svg');

    rerender({ href: '/sheet.svg' });
    expect(link.getAttribute('href')).toBe('/sheet.svg');

    unmount();
    expect(link.getAttribute('href')).toBe('/app.svg');
  });

  it('does nothing on a page without an icon link', () => {
    link.remove();

    expect(() => renderHook(() => useFavicon('/doc.svg')).unmount()).not.toThrow();
  });
});
