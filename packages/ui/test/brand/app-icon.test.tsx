import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { appFaviconSvg } from '../../src/brand/app-brands.ts';
import { AdminAppIcon, ContactsAppIcon, CoreAppIcon } from '../../src/brand/app-icon.tsx';

afterEach(cleanup);

describe('app icons', () => {
  it('draws the core mark as the same image as its favicon', () => {
    render(<CoreAppIcon size="lg" label="Ismou" />);

    const icon = screen.getByRole('img', { name: 'Ismou' });
    expect(icon.tagName).toBe('IMG');
    expect(icon.getAttribute('src')).toBe(
      `data:image/svg+xml,${encodeURIComponent(appFaviconSvg('core'))}`,
    );
    expect(icon.dataset.size).toBe('lg');
    expect(icon.dataset.brand).toBe('core');
    expect(icon.dataset.primary).toBe('blue');
    expect(icon.querySelector('[data-slot="mascot"]')).toBeNull();
  });

  it('gives each app its own primary', () => {
    const { container } = render(
      <>
        <ContactsAppIcon />
        <AdminAppIcon />
      </>,
    );

    const icons = [...container.querySelectorAll<HTMLElement>('[data-slot="app-icon"]')];
    expect(icons.map((icon) => [icon.dataset.brand, icon.dataset.primary])).toEqual([
      ['contacts', 'orange'],
      ['admin', 'blue'],
    ]);
  });

  it('is decorative without a label', () => {
    const { container } = render(<ContactsAppIcon />);

    const icon = container.querySelector('[data-slot="app-icon"]') as HTMLElement;
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('aria-label')).toBeNull();
  });
});
