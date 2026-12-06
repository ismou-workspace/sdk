import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from '../../src/components/button.tsx';

afterEach(cleanup);

describe('Button', () => {
  it('renders a native button with the default variant and size', () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });

    expect(button.tagName).toBe('BUTTON');
    expect(button.dataset.slot).toBe('button');
    expect(button.dataset.variant).toBe('default');
    expect(button.className).toContain('bg-primary');
    expect(button.className).toContain('h-9');
  });

  it('applies the requested variant and size', () => {
    render(
      <Button variant="destructive" size="sm">
        Delete
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Delete' });

    expect(button.dataset.variant).toBe('destructive');
    expect(button.className).toContain('bg-danger');
    expect(button.className).toContain('h-8');
    expect(button.className).not.toContain('bg-primary');
  });

  it('lets a caller class override a variant class', () => {
    render(<Button className="h-12">Tall</Button>);

    const className = screen.getByRole('button', { name: 'Tall' }).className;
    expect(className).toContain('h-12');
    expect(className).not.toContain('h-9');
  });

  it('shows a spinner before its label while loading, disabled meanwhile', () => {
    render(<Button loading>Save</Button>);
    const button = screen.getByRole<HTMLButtonElement>('button', { name: /Save/ });

    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('[data-slot="spinner"]')).not.toBeNull();
    expect(button.textContent).toBe('Save');
  });

  it('puts the spinner in place of an icon button icon while loading', () => {
    const { rerender } = render(
      <Button size="icon-sm" aria-label="Send">
        <svg data-testid="arrow" />
      </Button>,
    );
    expect(screen.getByTestId('arrow')).toBeTruthy();

    rerender(
      <Button size="icon-sm" aria-label="Send" loading>
        <svg data-testid="arrow" />
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Send' });
    expect(button.querySelector('[data-slot="spinner"]')).not.toBeNull();
    expect(screen.queryByTestId('arrow')).toBeNull();
  });

  it('renders its child element instead of a button with asChild', () => {
    render(
      <Button asChild variant="outline">
        <a href="/apps">Apps</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Apps' });

    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/apps');
    expect(link.dataset.slot).toBe('button');
    expect(link.className).toContain('border');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows a ghost toggle on while pressed: accent ground, primary icon', () => {
    render(
      <Button variant="ghost" size="icon-sm" aria-label="Temporary chat" aria-pressed>
        <svg />
      </Button>,
    );
    const toggle = screen.getByRole('button', { name: 'Temporary chat', pressed: true });

    expect(toggle.className).toContain('aria-pressed:bg-accent');
    expect(toggle.className).toContain('aria-pressed:text-primary');
  });
});
