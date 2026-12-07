import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { SwitchField } from '../../src/components/switch.tsx';

afterEach(cleanup);

function Setting() {
  const [on, setOn] = useState(false);
  return (
    <SwitchField
      id="sign-up"
      label="Anyone may sign up"
      description="Otherwise, only with an invitation."
      checked={on}
      onCheckedChange={setOn}
    />
  );
}

describe('SwitchField', () => {
  it('is a switch named by its label and described by what it means', () => {
    render(<Setting />);

    const toggle = screen.getByRole('switch', { name: 'Anyone may sign up' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(toggle.getAttribute('aria-describedby')).toBe('sign-up-description');
    expect(screen.getByText('Otherwise, only with an invitation.').id).toBe('sign-up-description');
  });

  it('turns on and off', () => {
    render(<Setting />);
    const toggle = screen.getByRole('switch', { name: 'Anyone may sign up' });

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
  });
});
