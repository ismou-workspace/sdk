import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Check } from '../../src/input/check.tsx';
import { CopyRecord } from '../../src/input/copy-record.tsx';
import { DatePicker } from '../../src/input/date-picker.tsx';
import { weekStartsOn } from '../../src/input/month.tsx';
import { keyGroups, RescueKey } from '../../src/input/rescue-key.tsx';
import { Select } from '../../src/input/select.tsx';
import { Swatches } from '../../src/input/swatches.tsx';

afterEach(cleanup);

const today = new Date(2026, 7, 24);

describe('Select', () => {
  it('shows the value under its name', () => {
    render(
      <Select
        label="Calendar"
        value="house"
        options={[{ value: 'house', label: 'House' }]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Calendar House' })).toBeTruthy();
  });
});

describe('DatePicker', () => {
  it('starts the week as the language does', () => {
    expect(weekStartsOn('en')).toBe(0);
    expect(weekStartsOn('fr')).toBe(1);
  });

  it('opens a month, goes from day to day with the arrows, and picks', () => {
    const onChange = vi.fn();
    render(
      <DatePicker label="Day" value={new Date(2026, 7, 27)} today={today} onChange={onChange} />,
    );
    const field = screen.getByRole('button', { name: /Day Thu/ });
    fireEvent.click(field);
    const day = screen.getByRole('button', { name: 'Thursday, August 27, 2026' });
    expect(document.activeElement).toBe(day);
    fireEvent.keyDown(day, { key: 'ArrowDown' });
    const next = screen.getByRole('button', { name: 'Thursday, September 3, 2026' });
    expect(document.activeElement).toBe(next);
    fireEvent.click(next);
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 8, 3));
    expect(field.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(field);
  });

  it('closes on Escape and gives the focus back', () => {
    render(<DatePicker label="Day" value={today} onChange={vi.fn()} />);
    const field = screen.getByRole('button', { name: /Day/ });
    fireEvent.click(field);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Previous month' }), { key: 'Escape' });
    expect(field.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Swatches', () => {
  it('names each colour and gives the one pressed', () => {
    const onChange = vi.fn();
    render(<Swatches value="mint" white onChange={onChange} />);
    expect(screen.getAllByRole('button')).toHaveLength(7);
    fireEvent.click(screen.getByRole('button', { name: 'Lilac' }));
    expect(onChange).toHaveBeenCalledWith('lilac');
  });
});

describe('CopyRecord', () => {
  it('copies each part by itself', () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(
      <CopyRecord
        record={{ id: 'mx', title: 'Mail', state: 'wrong', parts: [{ label: 'Name', value: '@' }] }}
      />,
    );
    expect(screen.getByText('Wrong value')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy Name: Mail' }));
    expect(writeText).toHaveBeenCalledWith('@');
    vi.unstubAllGlobals();
  });
});

describe('RescueKey', () => {
  it('shows groups of four, and goes on once the key is said saved', () => {
    expect(keyGroups('K7QF-2MNA 94')).toEqual(['K7QF', '2MNA', '94']);
    const onContinue = vi.fn();
    render(<RescueKey value="K7QF2MNA" onContinue={onContinue} />);
    const next = screen.getByRole<HTMLButtonElement>('button', { name: 'Continue' });
    expect(next.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(next);
    expect(onContinue).toHaveBeenCalledOnce();
  });
});

describe('a mixed tick', () => {
  it('stands as neither ticked nor empty until pressed', () => {
    render(
      <Check mixed checked={false} onChange={() => {}}>
        Some
      </Check>,
    );
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name: 'Some' }).indeterminate).toBe(
      true,
    );
  });
});
