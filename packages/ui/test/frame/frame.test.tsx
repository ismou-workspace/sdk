import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Artemis } from '../../src/artemis/artemis.tsx';
import { Account } from '../../src/frame/account.tsx';
import { Launcher, type LauncherApp } from '../../src/frame/launcher.tsx';
import { PageHead } from '../../src/frame/page-head.tsx';
import { SignIn } from '../../src/frame/sign-in.tsx';
import { Words } from '../../src/frame/words.tsx';

afterEach(cleanup);

const apps: LauncherApp[] = [
  { id: 'mail', name: 'Mail', href: '/mail', app: 'mail' },
  { id: 'drive', name: 'Drive', href: '/drive', app: 'drive' },
];

describe('Words', () => {
  it('marks where one is and says which place was picked', () => {
    const onSelect = vi.fn();
    render(
      <Words
        current="a"
        onSelect={onSelect}
        places={[
          { id: 'a', label: 'Inbox' },
          { id: 'b', label: 'Sent', href: '/sent' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Inbox' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('link', { name: 'Sent' }));
    expect(onSelect).toHaveBeenCalledWith('b');
  });
});

describe('Launcher', () => {
  it('names the app one is in, and hands a choice to the router', () => {
    const onSelect = vi.fn();
    render(<Launcher current={apps[1]} apps={apps} onSelect={onSelect} open />);
    expect(screen.getByRole('menuitem', { name: 'Drive' }).getAttribute('aria-current')).toBe(
      'page',
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mail' }));
    expect(onSelect).toHaveBeenCalledWith(apps[0]);
  });

  it('keeps the apps behind "Show more" until asked, and says the version under them', () => {
    const listed: LauncherApp[] = [
      ...apps,
      { id: 'office', name: 'Office', href: '/office', app: 'office', more: true },
    ];
    render(<Launcher current={apps[0]} apps={listed} version="1.0" open />);
    expect(screen.queryByRole('menuitem', { name: 'Office' })).toBeNull();
    expect(screen.getByText('Ismou 1.0, up to date')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(screen.getByRole('menuitem', { name: 'Office' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
    expect(screen.queryByRole('menuitem', { name: 'Office' })).toBeNull();
  });

  it('shows an app behind "Show more" at once when it is the current one', () => {
    const listed: LauncherApp[] = [
      ...apps,
      { id: 'office', name: 'Office', href: '/office', app: 'office', more: true },
    ];
    render(
      <Launcher current={{ id: 'office', name: 'Office', app: 'office' }} apps={listed} open />,
    );
    expect(screen.getByRole('menuitem', { name: 'Office' }).getAttribute('aria-current')).toBe(
      'page',
    );
  });
});

describe('Account', () => {
  it('lists this app’s settings first, and only what it was given', () => {
    render(
      <Account
        open
        person={{ name: 'Sacha', email: 'sacha@house.example' }}
        appSettings={{ app: 'Mail', onSelect: vi.fn() }}
        onSettings={vi.fn()}
        onSignOut={vi.fn()}
        storage={{ used: 19, text: '38 GB of 200' }}
      />,
    );
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Mail settings',
      'All settings',
      'Sign out',
    ]);
    expect(screen.getByText('38 GB of 200')).toBeTruthy();
  });
});

describe('PageHead', () => {
  it('shows two actions and puts the rest behind three dots', () => {
    const action = (id: string) => ({ id, label: id, onAct: vi.fn() });
    render(<PageHead title="House" onBack={vi.fn()} actions={['a', 'b', 'c'].map(action)} />);
    expect(screen.getByRole('button', { name: 'a' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'c' })).toBeNull();
    expect(screen.getByRole('button', { name: 'More actions' })).toBeTruthy();
  });
});

describe('SignIn', () => {
  it('submits by its one button', () => {
    const onSubmit = vi.fn();
    render(<SignIn title="Welcome" action="Enter" onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Enter' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('shows the three steps of setting up, those up to this one in ink', () => {
    render(<SignIn title="Set up" action="Continue" step={2} onSubmit={vi.fn()} />);
    const steps = screen.getByRole('img', { name: 'Step 2 of 3' });
    const bars = [...steps.querySelectorAll('i')];
    expect(bars.map((bar) => bar.className.includes('bg-ink'))).toEqual([true, true, false]);
  });

  it('shows no steps when it is not a step', () => {
    render(<SignIn title="Welcome" action="Enter" onSubmit={vi.fn()} />);
    expect(screen.queryByRole('img', { name: /Step/ })).toBeNull();
  });
});

describe('Artemis', () => {
  it('only moves her eyes', () => {
    const eyes = () => document.querySelector('g')?.getAttribute('style');
    const { rerender } = render(<Artemis state="waits" follows={false} />);
    expect(eyes()).toContain('translate(0px');
    rerender(<Artemis state="listens" typed={34} />);
    expect(eyes()).toContain('translate(0px, 2px)');
    rerender(<Artemis state="asleep" />);
    expect(document.querySelector('rect')?.getAttribute('style')).toContain('scaleY(0.16)');
  });
});
