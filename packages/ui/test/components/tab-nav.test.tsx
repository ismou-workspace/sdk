import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TabNav, TabNavItem } from '../../src/components/tab-nav.tsx';

afterEach(cleanup);

describe('TabNav', () => {
  it('names its navigation and marks the part shown as the current page', () => {
    render(
      <TabNav label="Settings">
        <TabNavItem href="/settings" active>
          General
        </TabNavItem>
        <TabNavItem asChild>
          <a href="/settings/admin">Administration</a>
        </TabNavItem>
      </TabNav>,
    );

    expect(screen.getByRole('navigation', { name: 'Settings' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'General' }).getAttribute('aria-current')).toBe('page');
    const other = screen.getByRole('link', { name: 'Administration' });
    expect(other.hasAttribute('aria-current')).toBe(false);
    expect(other.getAttribute('data-slot')).toBe('tab-nav-item');
  });
});
