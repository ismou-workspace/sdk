import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ContactsAppIcon, CoreAppIcon } from '../../src/brand/app-icon.tsx';
import { AppSwitcher } from '../../src/components/app-switcher.tsx';

afterEach(cleanup);

describe('AppSwitcher', () => {
  it('opens a grid of app links from the dots button, under the platform’s name', async () => {
    render(
      <AppSwitcher
        apps={[
          { id: 'core', name: 'Ismou', href: 'http://core.test/', icon: <CoreAppIcon /> },
          {
            id: 'contacts',
            name: 'Contacts',
            href: 'http://contacts.test/',
            icon: <ContactsAppIcon />,
            current: true,
          },
        ]}
      />,
    );

    fireEvent.keyDown(screen.getByRole('button', { name: 'Apps' }), { key: 'Enter' });

    const core = await screen.findByRole('menuitem', { name: 'Ismou' });
    expect(core.getAttribute('href')).toBe('http://core.test/');
    const contacts = screen.getByRole('menuitem', { name: 'Contacts' });
    expect(contacts.getAttribute('aria-current')).toBe('page');
    expect(contacts.querySelector('[data-slot="app-icon"]')).not.toBeNull();
    expect(screen.getByText('Ismou Workspace')).toBeTruthy();
  });

  it('keeps the apps seldom opened under a "Show more", in their order', async () => {
    const app = (id: string, more = false, current = false) => ({
      id,
      name: id,
      href: `http://${id}.test/`,
      icon: <CoreAppIcon />,
      more,
      current,
    });
    render(
      <AppSwitcher
        apps={[app('Drive'), app('Office', true), app('Google', true), app('Admin', true)]}
      />,
    );

    fireEvent.keyDown(screen.getByRole('button', { name: 'Apps' }), { key: 'Enter' });
    await screen.findByRole('menuitem', { name: 'Drive' });
    expect(screen.queryByRole('menuitem', { name: 'Office' })).toBeNull();

    const showMore = screen.getByRole('menuitem', { name: 'Show more' });
    expect(showMore.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(showMore);

    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Drive',
      'Show less',
      'Office',
      'Google',
      'Admin',
    ]);
  });

  it('shows more from the start when the current app is one of them', async () => {
    render(
      <AppSwitcher
        apps={[
          { id: 'drive', name: 'Drive', href: 'http://drive.test/', icon: <CoreAppIcon /> },
          {
            id: 'admin',
            name: 'Admin',
            href: 'http://admin.test/',
            icon: <CoreAppIcon />,
            more: true,
            current: true,
          },
        ]}
      />,
    );

    fireEvent.keyDown(screen.getByRole('button', { name: 'Apps' }), { key: 'Enter' });

    const admin = await screen.findByRole('menuitem', { name: 'Admin' });
    expect(admin.getAttribute('aria-current')).toBe('page');
  });
});
