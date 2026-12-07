import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountMenu } from '../../src/components/account-menu.tsx';

afterEach(cleanup);

function open() {
  fireEvent.keyDown(screen.getByRole('button', { description: 'Account menu' }), {
    key: 'Enter',
  });
}

describe('AccountMenu', () => {
  it('is a line naming the account', () => {
    render(
      <AccountMenu
        avatarSeed="acc-1"
        name="Ada Lovelace"
        email="ada@example.com"
        onSignOut={() => {}}
      />,
    );

    const trigger = screen.getByRole('button', { description: 'Account menu' });
    expect(trigger.textContent).toContain('Ada Lovelace');
    expect(trigger.textContent).toContain('ada@example.com');
  });

  it('offers "Manage account" and "Sign out"', async () => {
    const onSignOut = vi.fn();
    render(
      <AccountMenu
        avatarSeed="acc-1"
        name="Ada Lovelace"
        email="ada@example.com"
        onSignOut={onSignOut}
        manageAccountLink={<a href="http://core.test/account" />}
      />,
    );
    open();

    const manage = await screen.findByRole('menuitem', { name: 'Manage account' });
    expect(manage.getAttribute('href')).toBe('http://core.test/account');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('has only "Sign out" without a manage link', async () => {
    render(
      <AccountMenu avatarSeed="acc-1" name="Ada" email="ada@example.com" onSignOut={() => {}} />,
    );
    open();

    expect(await screen.findByRole('menuitem', { name: 'Sign out' })).toBeTruthy();
    expect(screen.queryByRole('menuitem', { name: 'Manage account' })).toBeNull();
  });
});
