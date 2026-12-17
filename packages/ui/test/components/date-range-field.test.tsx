import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateRangeField } from '../../src/components/date-range-field.tsx';

afterEach(cleanup);

describe('DateRangeField', () => {
  it('bounds each date by the other and reports a cleared one as undefined', () => {
    const onFromChange = vi.fn();
    const onToChange = vi.fn();
    render(
      <DateRangeField
        from="2026-12-01"
        to="2026-12-24"
        onFromChange={onFromChange}
        onToChange={onToChange}
      />,
    );
    const [from, to] = screen.getAllByDisplayValue(/2026/) as HTMLInputElement[];

    expect(from?.max).toBe('2026-12-24');
    expect(to?.min).toBe('2026-12-01');
    fireEvent.change(from as HTMLInputElement, { target: { value: '' } });
    fireEvent.change(to as HTMLInputElement, { target: { value: '2026-12-31' } });
    expect(onFromChange).toHaveBeenCalledWith(undefined);
    expect(onToChange).toHaveBeenCalledWith('2026-12-31');
  });
});
