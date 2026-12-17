import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SearchableOptions } from '../../src/components/searchable-options.tsx';

afterEach(cleanup);

const OPTIONS = [
  { value: 'ada', content: 'Ada' },
  { value: 'grace', content: 'Grace' },
];

function renderOptions(props: Partial<Parameters<typeof SearchableOptions>[0]> = {}) {
  const onSelect = vi.fn();
  const onSearchChange = vi.fn();
  render(
    <SearchableOptions
      search=""
      onSearchChange={onSearchChange}
      searchLabel="Search users"
      options={OPTIONS}
      value="grace"
      onSelect={onSelect}
      {...props}
    />,
  );
  return { onSelect, onSearchChange };
}

describe('SearchableOptions', () => {
  it('lists the options, marks the chosen one, and offers the choice of nothing first', () => {
    const { onSelect, onSearchChange } = renderOptions({
      emptyOption: { value: '', label: 'All users' },
    });

    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(['All users', 'Ada', 'Grace']);
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
    ]);
    fireEvent.click(buttons[0] as HTMLElement);
    expect(onSelect).toHaveBeenCalledWith('');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search users' }), {
      target: { value: 'ad' },
    });
    expect(onSearchChange).toHaveBeenCalledWith('ad');
  });

  it('says why there is nothing to choose: a notice over the options, else no match', () => {
    cleanup();
    renderOptions({ notice: 'Directory unavailable.' });
    expect(screen.getByText('Directory unavailable.')).toBeTruthy();
    expect(screen.queryByText('Ada')).toBeNull();

    cleanup();
    renderOptions({ options: [], emptyText: 'Nobody called that.' });
    expect(screen.getByText('Nobody called that.')).toBeTruthy();

    cleanup();
    renderOptions({ options: [] });
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('list').textContent).not.toBe('');
  });
});
