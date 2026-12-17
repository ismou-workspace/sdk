import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SignInLayout } from '../../src/layout/sign-in-layout.tsx';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SignInLayout', () => {
  it('renders the slogan, the white mascot, the heading and the form', () => {
    const { container } = render(
      <SignInLayout
        slogan="One password — that's it."
        heading="Sign in"
        footer={<a href="/register">Register</a>}
      >
        <form aria-label="Sign in form" />
      </SignInLayout>,
    );

    expect(screen.getByText("One password — that's it.")).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeTruthy();
    expect(screen.getByRole('form', { name: 'Sign in form' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Register' })).toBeTruthy();
    // The mascot is drawn in white on the brand surface.
    const mascot = container.querySelector('[data-slot="mascot"]');
    expect(mascot?.querySelector('svg')?.innerHTML).toContain('fill="white"');
  });

  it('has no slogan nor heading by default', () => {
    const { container } = render(
      <SignInLayout>
        <p>Form</p>
      </SignInLayout>,
    );

    expect(screen.queryByRole('heading')).toBeNull();
    expect(container.querySelector('[data-slot="brand-surface"] p')).toBeNull();
  });
});
