import { HouseIcon, UsersIcon } from '@phosphor-icons/react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppFrame } from '../../src/layout/app-frame.tsx';
import { SidebarNav, SidebarNavItem, SidebarNavSection } from '../../src/layout/sidebar-nav.tsx';

afterEach(cleanup);

function renderFrame(layout: 'panel' | 'panels' = 'panel') {
  return render(
    <AppFrame
      appIcon={<span data-testid="app-icon" />}
      appName="Contacts"
      brandLink={<a href="/" />}
      navigation={
        <SidebarNav>
          <SidebarNavSection label="Workspace">
            <SidebarNavItem asChild active icon={<HouseIcon />}>
              <a href="/">Home</a>
            </SidebarNavItem>
            <SidebarNavItem icon={<UsersIcon />} badge={3}>
              People
            </SidebarNavItem>
          </SidebarNavSection>
        </SidebarNav>
      }
      search={<input aria-label="Search" />}
      account={<button type="button">Account</button>}
      layout={layout}
    >
      <p>Page content</p>
    </AppFrame>,
  );
}

describe('AppFrame', () => {
  it('renders the brand cell, the sidebar, the topbar slots and the content', () => {
    const { container } = renderFrame();

    const brand = container.querySelector('[data-slot="app-frame-brand"]') as HTMLElement;
    const brandLink = within(brand).getByRole('link', { name: 'Contacts' });
    expect(brandLink.getAttribute('href')).toBe('/');
    expect(within(brand).getByTestId('app-icon')).toBeTruthy();

    const topbar = screen.getByRole('banner');
    expect(within(topbar).getByRole('textbox', { name: 'Search' })).toBeTruthy();
    expect(within(topbar).getByRole('button', { name: 'Account' })).toBeTruthy();

    expect(within(screen.getByRole('main')).getByText('Page content')).toBeTruthy();
  });

  it('marks the active navigation item as the current page', () => {
    renderFrame();
    const nav = screen.getByRole('navigation', { name: 'Main' });

    expect(within(nav).getByText('Workspace')).toBeTruthy();
    const home = within(nav).getByRole('link', { name: 'Home' });
    expect(home.getAttribute('aria-current')).toBe('page');
    expect(home.dataset.active).toBe('true');
    // A white pill, a semibold label and a filled icon in the primary.
    expect(home.className).toContain('data-[active]:bg-panel');
    expect(home.className).toContain('data-[active]:font-semibold');
    expect(home.querySelector('.text-primary')).not.toBeNull();
    // Phosphor's fill weight: a different drawing than the regular house.
    const { container: regular } = render(<HouseIcon />);
    expect(home.querySelector('svg')?.innerHTML).not.toBe(regular.querySelector('svg')?.innerHTML);
    const people = within(nav).getByRole('button', { name: 'People' });
    expect(people.getAttribute('aria-current')).toBeNull();
    expect(people.querySelector('.bg-primary')).toBeNull();
    const { container: regularUsers } = render(<UsersIcon />);
    expect(people.querySelector('svg')?.innerHTML).toBe(
      regularUsers.querySelector('svg')?.innerHTML,
    );
  });

  it('keeps the badge out of the accessible name and reads it as the description', () => {
    render(
      <ul>
        <SidebarNavItem badge={2}>All contacts</SidebarNavItem>
        <SidebarNavItem badge={5} badgeLabel="5 companies">
          Companies
        </SidebarNavItem>
      </ul>,
    );

    expect(screen.getByRole('button', { name: 'All contacts', description: '2' })).toBeTruthy();
    const companies = screen.getByRole('button', {
      name: 'Companies',
      description: '5 companies',
    });
    expect(within(companies).getByTitle('5 companies').textContent).toBe('5');
  });

  it('draws no line nor surface around the brand, the sidebar and the topbar', () => {
    const { container } = renderFrame();

    const brand = container.querySelector('[data-slot="app-frame-brand"]') as HTMLElement;
    const sidebar = container.querySelector('[data-slot="app-frame-sidebar"]') as HTMLElement;
    for (const element of [brand, sidebar, screen.getByRole('banner')]) {
      expect(element.className).not.toMatch(/\bborder-|\bbg-/);
    }
  });

  it('draws no horizontal line in the mobile navigation sheet either', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      renderFrame();
      fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));

      const sheet = screen.getByRole('dialog', { name: 'Navigation' });
      expect(within(sheet).getByRole('link', { name: 'Contacts' })).toBeTruthy();
      for (const element of sheet.querySelectorAll('*')) {
        expect(element.getAttribute('class') ?? '').not.toMatch(/\bborder-[bt]\b/);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('credits Ismou, naming its version when given one', () => {
    const { container, rerender } = render(
      <AppFrame appIcon={null} appName="Admin" navigation={null}>
        <p>Page content</p>
      </AppFrame>,
    );
    const credit = () => container.querySelector('[data-slot="app-frame-credit"]')?.textContent;
    expect(credit()).toBe('by Ismou');

    rerender(
      <AppFrame appIcon={null} appName="Admin" navigation={null} version="0.5.3">
        <p>Page content</p>
      </AppFrame>,
    );
    expect(credit()).toBe('Ismou 0.5.3');
  });

  it('puts the page in one panel by default', () => {
    renderFrame();
    const panels = screen.getByRole('main').querySelectorAll('[data-slot="panel"]');

    expect(panels).toHaveLength(1);
    expect(panels[0]?.textContent).toBe('Page content');
  });

  it('lets a page lay out its own panels', () => {
    renderFrame('panels');
    const main = screen.getByRole('main');

    expect(main.querySelector('[data-slot="panel"]')).toBeNull();
    expect(main.firstElementChild?.textContent).toBe('Page content');
  });
});
