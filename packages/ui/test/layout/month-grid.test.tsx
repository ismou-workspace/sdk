import { LocaleProvider } from '@ismou-workspace/translations/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MonthGrid } from '../../src/layout/month-grid.tsx';

afterEach(cleanup);

describe('MonthGrid', () => {
  it.each([
    ['en', '3 more'],
    ['fr', '3 de plus'],
  ] as const)('says in %s how many more things happen a day, opening it', (locale, label) => {
    const onOpen = vi.fn();
    render(
      <LocaleProvider locale={locale}>
        <MonthGrid
          weekdays={['Mon']}
          weeks={[
            [{ key: '2026-06-01', label: '1', description: 'Monday 1 June', more: 3, onOpen }],
          ]}
        />
      </LocaleProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
