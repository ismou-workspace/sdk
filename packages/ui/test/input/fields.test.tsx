import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Check, Radio, Tick } from '../../src/input/check.tsx';
import { CodeField } from '../../src/input/code-field.tsx';
import { EditInPlace } from '../../src/input/edit-in-place.tsx';
import { Field } from '../../src/input/field.tsx';
import { Segments } from '../../src/input/segments.tsx';
import { Stepper } from '../../src/input/stepper.tsx';
import { Strength } from '../../src/input/strength.tsx';
import { Switch } from '../../src/input/switch.tsx';

afterEach(cleanup);

describe('Field', () => {
  it('names its input, describes it with its help and error', () => {
    render(<Field label="Mail" help="Yours." error="Add the end." />);
    const input = screen.getByRole('textbox', { name: 'Mail' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const described = input.getAttribute('aria-describedby')?.split(' ') ?? [];
    expect(described.map((id) => document.getElementById(id)?.textContent)).toEqual([
      'Yours.',
      'Add the end.',
    ]);
  });

  it('shows a password by its eye', () => {
    render(<Field label="Password" type="password" />);
    fireEvent.click(screen.getByRole('button', { name: 'Show the password' }));
    expect(screen.getByLabelText('Password').getAttribute('type')).toBe('text');
  });
});

describe('Check, Radio and Switch', () => {
  it('answer to their whole line', () => {
    const changed = vi.fn();
    render(
      <>
        <Check>Sun cream</Check>
        <Radio name="warn">Never</Radio>
        <Switch label="Back up" onCheckedChange={changed} />
      </>,
    );
    fireEvent.click(screen.getByText('Sun cream'));
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(true);
    fireEvent.click(screen.getByText('Never'));
    expect(screen.getByRole<HTMLInputElement>('radio').checked).toBe(true);
    fireEvent.click(screen.getByText('Back up'));
    expect(changed).toHaveBeenCalledWith(true);
  });
});

describe('Segments and Stepper', () => {
  it('say which is chosen and give the one pressed', () => {
    const onChange = vi.fn();
    render(
      <Segments
        label="Span"
        value="month"
        onChange={onChange}
        options={[
          { value: 'month', label: 'Month' },
          { value: 'day', label: 'Day' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Month' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Day' }));
    expect(onChange).toHaveBeenCalledWith('day');
  });

  it('steps within its bounds', () => {
    const onChange = vi.fn();
    render(<Stepper label="People" value={1} min={1} onChange={onChange} />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Less' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

describe('CodeField', () => {
  it('fills from a paste and submits at the last digit', () => {
    const onChange = vi.fn();
    const onComplete = vi.fn();
    render(<CodeField label="Code" value="" onChange={onChange} onComplete={onComplete} />);
    fireEvent.paste(screen.getByRole('textbox', { name: 'Digit 1 of 6' }), {
      clipboardData: { getData: () => '12 34 56' },
    });
    expect(onChange).toHaveBeenCalledWith('123456');
    expect(onComplete).toHaveBeenCalledWith('123456');
  });

  it('takes the digit before out with Backspace on an empty box', () => {
    const onChange = vi.fn();
    render(<CodeField label="Code" value="12" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Digit 3 of 6' }), { key: 'Backspace' });
    expect(onChange).toHaveBeenCalledWith('1');
  });
});

describe('EditInPlace', () => {
  const open = () => fireEvent.click(screen.getByRole('button', { name: 'Change Name: Old' }));

  it('keeps on Enter and leaves on Escape', async () => {
    const onKeep = vi.fn();
    render(<EditInPlace label="Name" value="Old" onKeep={onKeep} />);
    open();
    const input = screen.getByRole('textbox', { name: 'Name' });
    fireEvent.change(input, { target: { value: 'New' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onKeep).not.toHaveBeenCalled();
    open();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New' } });
    await act(async () => fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' }));
    expect(onKeep).toHaveBeenCalledWith('New');
  });

  it('keeps the text and says why when refused', async () => {
    render(
      <EditInPlace label="Name" value="Old" onKeep={() => Promise.reject(new Error('Taken.'))} />,
    );
    open();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New' } });
    await act(async () => fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' }));
    expect(screen.getByRole('alert').textContent).toBe('Taken.');
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('New');
  });
});

describe('Strength', () => {
  it('shows an empty meter and the word “Strength” before anything is typed', () => {
    const { container } = render(<Strength />);
    expect(container.querySelectorAll('.bg-ink')).toHaveLength(0);
    expect(container.querySelectorAll('.bg-track')).toHaveLength(5);
    expect(screen.getByRole('status').textContent).toBe('Strength');
  });

  it('fills its pills up to its level, and says the level', () => {
    const { container } = render(<Strength level={2} />);
    expect(container.querySelectorAll('.bg-ink')).toHaveLength(3);
    expect(screen.getByRole('status').textContent).toBe('Fair');
  });
});

describe('Tick', () => {
  it('is the 24 circle of a row, a radio that is ticked on its own', () => {
    render(<Tick type="radio" name="sender" aria-label="Lou" defaultChecked />);
    const input = screen.getByLabelText('Lou') as HTMLInputElement;
    expect(input.type).toBe('radio');
    expect(input.checked).toBe(true);
    expect(input.className).toContain('size-6');
  });
});
