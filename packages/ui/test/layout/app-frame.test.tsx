import { HouseIcon, UsersIcon } from '@phosphor-icons/react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistantDock } from '../../src/components/assistant-dock.tsx';
import { MainAction } from '../../src/components/main-action.tsx';
import { AppFrame } from '../../src/layout/app-frame.tsx';
import { SidebarNav, SidebarNavItem, SidebarNavSection } from '../../src/layout/sidebar-nav.tsx';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

function renderFrame(layout: 'panel' | 'panels' = 'panel', action?: React.ReactNode) {
  return render(
    <AppFrame
      appIcon={<span data-testid="app-icon" />}
      action={action}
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
          <SidebarNavSection label="Recent">
            <SidebarNavItem>Plain entry</SidebarNavItem>
          </SidebarNavSection>
        </SidebarNav>
      }
      search={<input aria-label="Search" />}
      account={<button type="button">Account</button>}
      sidebarFooter={<p>Read only</p>}
      layout={layout}
    >
      <p>Page content</p>
    </AppFrame>,
  );
}

describe('AppFrame', () => {
  it('holds the brand, the search, the navigation and the account in the sidebar, without a topbar', () => {
    const { container } = renderFrame();

    const sidebar = container.querySelector('[data-slot="app-frame-sidebar"]') as HTMLElement;
    const brand = container.querySelector('[data-slot="app-frame-brand"]') as HTMLElement;
    expect(sidebar.contains(brand)).toBe(true);
    const brandLink = within(brand).getByRole('link', { name: 'Contacts' });
    expect(brandLink.getAttribute('href')).toBe('/');
    expect(within(brand).getByTestId('app-icon')).toBeTruthy();

    // From the top: the brand, the search, the navigation, the footer, the account.
    const order = [
      brand,
      within(sidebar).getByRole('textbox', { name: 'Search' }),
      within(sidebar).getByRole('navigation', { name: 'Main' }),
      within(sidebar).getByText('Read only'),
      within(sidebar).getByRole('button', { name: 'Account' }),
    ];
    for (let index = 1; index < order.length; index++) {
      const previous = order[index - 1] as HTMLElement;
      expect(
        previous.compareDocumentPosition(order[index] as HTMLElement) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }

    expect(screen.queryByRole('banner')).toBeNull();
    expect(within(screen.getByRole('main')).getByText('Page content')).toBeTruthy();
  });

  it('opens the app switcher from the app name when it has the apps', async () => {
    render(
      <AppFrame
        appIcon={null}
        appName="Contacts"
        brandLink={<a href="/" />}
        apps={[
          { id: 'drive', name: 'Drive', href: 'http://drive.test/', icon: null },
          { id: 'contacts', name: 'Contacts', href: '/', icon: null, current: true },
        ]}
        navigation={null}
      >
        <p>Page content</p>
      </AppFrame>,
    );

    expect(screen.queryByRole('link', { name: 'Contacts' })).toBeNull();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Contacts, switch app' }), {
      key: 'Enter',
    });
    const drive = await screen.findByRole('menuitem', { name: 'Drive' });
    expect(drive.getAttribute('href')).toBe('http://drive.test/');
  });

  it('marks the active navigation item as the current page', () => {
    renderFrame();
    const nav = screen.getByRole('navigation', { name: 'Main' });

    expect(within(nav).getByText('Workspace')).toBeTruthy();
    const home = within(nav).getByRole('link', { name: 'Home' });
    expect(home.getAttribute('aria-current')).toBe('page');
    expect(home.dataset.active).toBe('true');
    // A white pill, a medium label and a filled icon in the primary.
    expect(home.className).toContain('data-[active]:bg-panel');
    expect(home.className).toContain('data-[active]:font-medium');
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

  it('draws no line nor surface around the brand and the sidebar', () => {
    const { container } = renderFrame();

    const brand = container.querySelector('[data-slot="app-frame-brand"]') as HTMLElement;
    const sidebar = container.querySelector('[data-slot="app-frame-sidebar"]') as HTMLElement;
    for (const element of [brand, sidebar]) {
      expect(element.className).not.toMatch(/bborder-|bbg-/);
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
      // On a small screen, a slim bar holds the navigation's button and the search.
      const bar = screen.getByRole('banner');
      expect(within(bar).getByRole('textbox', { name: 'Search' })).toBeTruthy();
      expect(bar.className).not.toMatch(/bborder-|bbg-/);
      fireEvent.click(within(bar).getByRole('button', { name: 'Open navigation' }));

      const sheet = screen.getByRole('dialog', { name: 'Navigation' });
      expect(within(sheet).getByRole('link', { name: 'Contacts' })).toBeTruthy();
      expect(within(sheet).getByRole('button', { name: 'Account' })).toBeTruthy();
      for (const element of sheet.querySelectorAll('*')) {
        expect(element.getAttribute('class') ?? '').not.toMatch(/\bborder-[bt]\b/);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('names the platform’s version only when given one', () => {
    const { container, rerender } = render(
      <AppFrame appIcon={null} appName="Admin" navigation={null}>
        <p>Page content</p>
      </AppFrame>,
    );
    const credit = () => container.querySelector('[data-slot="app-frame-credit"]')?.textContent;
    expect(credit()).toBeUndefined();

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

  it('floats the assistant over the bottom of the panels', () => {
    render(
      <AppFrame appIcon={null} appName="Calendar" navigation={null} assistant={<p>Assistant</p>}>
        <p>Page content</p>
      </AppFrame>,
    );
    const main = screen.getByRole('main');
    const panels = main.querySelector('[data-slot="app-frame-panels"]') as HTMLElement;
    const layer = panels.querySelector('[data-slot="app-frame-assistant"]') as HTMLElement;

    expect(panels.firstElementChild?.textContent).toBe('Page content');
    expect(layer.textContent).toBe('Assistant');
    expect(layer.className).toContain('pointer-events-none');
  });

  it('says when an assistant is shown, so floating elements stand above it', () => {
    render(
      <AppFrame
        appIcon={null}
        appName="Calendar"
        navigation={null}
        assistant={<AssistantDock name="Artemis" openUrl="https://artemis.example.com/" />}
      >
        <p>Page content</p>
      </AppFrame>,
    );

    const frame = document.querySelector('[data-slot="app-frame"]') as HTMLElement;
    expect(frame.hasAttribute('data-assistant')).toBe(true);
  });

  it('heads the sidebar with the main action, under the app name and above the search', () => {
    const onClick = vi.fn();
    const { container } = renderFrame(
      'panel',
      <MainAction label="New contact" onClick={onClick} />,
    );
    const sidebar = container.querySelector('[data-slot="app-frame-sidebar"]') as HTMLElement;
    const brand = container.querySelector('[data-slot="app-frame-brand"]') as HTMLElement;
    const action = within(sidebar).getByRole('button', { name: 'New contact' });
    const search = within(sidebar).getByRole('textbox', { name: 'Search' });

    // A primary button of the design system, labelled, across the sidebar.
    expect(action.dataset.slot).toBe('main-action');
    expect(action.dataset.variant).toBe('default');
    expect(action.textContent).toBe('New contact');
    expect(action.className).toContain('w-full');
    expect(brand.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(action.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Nothing floats over the panels any more.
    expect(
      within(screen.getByRole('main')).queryByRole('button', { name: 'New contact' }),
    ).toBeNull();
    fireEvent.click(action);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('folds the sidebar into a rail of icons, and back, remembering it', () => {
    const { container } = renderFrame('panel', <MainAction label="New contact" />);
    const frame = container.querySelector('[data-slot="app-frame"]') as HTMLElement;
    const sidebar = container.querySelector('[data-slot="app-frame-sidebar"]') as HTMLElement;

    const collapse = within(sidebar).getByRole('button', { name: 'Collapse sidebar' });
    expect(collapse.getAttribute('aria-expanded')).toBe('true');
    expect(collapse.dataset.variant).toBe('ghost');
    fireEvent.click(collapse);

    expect(frame.hasAttribute('data-sidebar-collapsed')).toBe(true);
    expect(window.localStorage.getItem('ismou.sidebar.collapsed')).toBe('true');
    // The main action: its icon alone, its label its name and tooltip.
    const action = within(sidebar).getByRole('button', { name: 'New contact' });
    expect(action.textContent).toBe('');
    expect(action.getAttribute('title')).toBe('New contact');
    // The brand: the icon alone, the name kept for assistive technologies.
    expect(within(sidebar).getByRole('link', { name: 'Contacts' }).getAttribute('title')).toBe(
      'Contacts',
    );
    // Top-level items keep their name and show it as a tooltip; no headings, notes or badges.
    const nav = within(sidebar).getByRole('navigation', { name: 'Main' });
    expect(within(nav).queryByText('Workspace')).toBeNull();
    expect(
      within(nav).getByRole('link', { name: 'Home' }).closest('li')?.getAttribute('title'),
    ).toBe('Home');
    expect(
      within(nav).getByRole('button', { name: 'People' }).closest('li')?.getAttribute('title'),
    ).toBe('People');
    expect(within(sidebar).queryByText('Read only')).toBeNull();
    // An item without an icon waits for the sidebar to unfold, and so does its emptied section.
    expect(within(nav).queryByRole('button', { name: 'Plain entry' })).toBeNull();
    expect(within(nav).queryByText('Recent')).toBeNull();

    const expand = within(sidebar).getByRole('button', { name: 'Expand sidebar' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(expand);
    expect(frame.hasAttribute('data-sidebar-collapsed')).toBe(false);
    expect(within(sidebar).getByRole('button', { name: 'New contact' }).textContent).toBe(
      'New contact',
    );

    // Remembered across visits.
    fireEvent.click(within(sidebar).getByRole('button', { name: 'Collapse sidebar' }));
    cleanup();
    const again = renderFrame();
    expect(
      again.container
        .querySelector('[data-slot="app-frame"]')
        ?.hasAttribute('data-sidebar-collapsed'),
    ).toBe(true);
  });

  it('folds the sidebar with ⌘B / Ctrl B, except while typing', () => {
    const { container } = renderFrame();
    const frame = container.querySelector('[data-slot="app-frame"]') as HTMLElement;

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Search' }), { key: 'b', ctrlKey: true });
    expect(frame.hasAttribute('data-sidebar-collapsed')).toBe(false);

    fireEvent.keyDown(document.body, { key: 'b', ctrlKey: true });
    expect(frame.hasAttribute('data-sidebar-collapsed')).toBe(true);
    fireEvent.keyDown(document.body, { key: 'b', metaKey: true });
    expect(frame.hasAttribute('data-sidebar-collapsed')).toBe(false);
  });

  it('ends the bar of narrow screens with the main action’s icon, never folded', () => {
    window.localStorage.setItem('ismou.sidebar.collapsed', 'true');
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      renderFrame('panel', <MainAction label="New contact" />);
      const bar = screen.getByRole('banner');
      const action = within(bar).getByRole('button', { name: 'New contact' });
      expect(action.textContent).toBe('');
      expect(bar.lastElementChild).toBe(action);
      expect(document.querySelector('[data-sidebar-collapsed]')).toBeNull();
      expect(within(bar).queryByRole('button', { name: 'Expand sidebar' })).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
