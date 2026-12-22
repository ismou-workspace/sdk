import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SidebarNavItem, SidebarNavSection } from '../../src/layout/sidebar-nav.tsx';

afterEach(cleanup);

describe('SidebarNavSection', () => {
  it('draws its heading and items as before when not collapsible', () => {
    const { container } = render(
      <SidebarNavSection label="Recent" action={<button type="button">Add</button>}>
        <SidebarNavItem>Plain entry</SidebarNavItem>
      </SidebarNavSection>,
    );

    expect(screen.getByText('Recent').closest('button')).toBeNull();
    expect(container.querySelector('[data-slot="sidebar-nav-section-toggle"]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
    expect(container.querySelector('ul')?.hasAttribute('hidden')).toBe(false);
    expect(container.querySelector('ul')?.hasAttribute('id')).toBe(false);
  });

  it('folds its items under a heading button, closed when defaultExpanded is false', () => {
    render(
      <SidebarNavSection label="Secondary chats" collapsible defaultExpanded={false}>
        <SidebarNavItem>Old conversation</SidebarNavItem>
      </SidebarNavSection>,
    );

    const toggle = screen.getByRole('button', { name: 'Secondary chats' });
    expect(toggle.getAttribute('type')).toBe('button');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    const list = screen.getByText('Old conversation').closest('ul') as HTMLElement;
    expect(list.hasAttribute('data-folded')).toBe(true);
    // Hidden, not unmounted: its items stay in the tree.
    expect(screen.getByText('Old conversation')).toBeTruthy();

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(list.hasAttribute('data-folded')).toBe(false);
    expect(toggle.getAttribute('aria-controls')).toBe(list.id);
  });

  it('is open by default, and the action stays beside the heading button, not inside it', () => {
    render(
      <SidebarNavSection
        label="Projects"
        collapsible
        action={<button type="button">New project</button>}
      >
        <SidebarNavItem>Ismou</SidebarNavItem>
      </SidebarNavSection>,
    );

    const toggle = screen.getByRole('button', { name: 'Projects' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Ismou').closest('ul')?.hasAttribute('data-folded')).toBe(false);
    const action = screen.getByRole('button', { name: 'New project' });
    expect(toggle.contains(action)).toBe(false);
    expect(action.parentElement).toBe(toggle.parentElement);
  });
});
