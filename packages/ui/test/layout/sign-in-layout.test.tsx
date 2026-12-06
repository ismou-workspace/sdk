import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SignInLayout } from '../../src/layout/sign-in-layout.tsx';
import { mountAvatar } from '../support/mock-open-bot-avatar.ts';

vi.mock('open-bot-avatar/dom', () => import('../support/mock-open-bot-avatar.ts'));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SignInLayout', () => {
  it('renders the slogan, the white mascot, the heading and the form', () => {
    render(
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
    expect(mountAvatar).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ color: 'white' }),
    );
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
