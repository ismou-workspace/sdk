import { UsersIcon } from '@phosphor-icons/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SettingsCard } from '../../src/front/settings-card.tsx';

afterEach(cleanup);

describe('SettingsCard', () => {
  it('opens the app’s settings, saying its state and what needs a look', () => {
    const onOpen = vi.fn();
    render(
      <ul>
        <SettingsCard
          app="mail"
          tint="blue"
          name="Mail"
          state="2 mailboxes"
          badge={{ label: 'To check', tone: 'warning' }}
          onOpen={onOpen}
        />
      </ul>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Mail.*2 mailboxes/ }));
    expect(onOpen).toHaveBeenCalled();
    // The dot of a phone says in words what its colour does.
    expect(screen.getByRole('img', { name: 'To check' })).toBeTruthy();
  });

  it('shows a drawing for what is no app', () => {
    const { container } = render(
      <ul>
        <SettingsCard icon={UsersIcon} tint="mint" name="People" state="2 accounts" href="/p" />
      </ul>,
    );
    expect(container.querySelector('svg')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });

  it('shows its own scene in place of the picture', () => {
    const { container } = render(
      <ul>
        <SettingsCard
          tint="pink"
          name="People"
          state="4 accounts"
          scene={<span>Four faces</span>}
          href="/people"
        />
      </ul>,
    );
    expect(screen.getByText('Four faces')).toBeTruthy();
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  it('is a link when it has an address', () => {
    render(
      <ul>
        <SettingsCard app="drive" tint="butter" name="Drive" state="38 GB" href="/drive" />
      </ul>,
    );
    expect(screen.getByRole('link').getAttribute('href')).toBe('/drive');
  });
});
