import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Filter, FilterTags } from '../../src/act/filter.tsx';

afterEach(cleanup);

describe('Filter', () => {
  it('shows what is lit and says which one is pressed', () => {
    const onToggle = vi.fn();
    render(
      <Filter
        label="Kind"
        value={['photos']}
        onToggle={onToggle}
        options={[
          { value: 'photos', label: 'Photos' },
          { value: 'files', label: 'Files' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Photos' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Files' }));
    expect(onToggle).toHaveBeenCalledWith('files');
  });
});

describe('Filter with a colour', () => {
  it('draws a dot in place of an icon', () => {
    const { container } = render(
      <Filter
        label="Calendars"
        value={[]}
        onToggle={vi.fn()}
        options={[{ value: 'work', label: 'Work', dot: 'mint' }]}
      />,
    );
    expect(container.querySelector('[data-tint="mint"]')).not.toBeNull();
  });
});

describe('FilterTags', () => {
  it('removes a filter by its cross, and is nothing without one', () => {
    const onRemove = vi.fn();
    const { rerender, container } = render(
      <FilterTags tags={[{ id: 'g', label: 'Google', onRemove }]} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Stop showing only Google' }));
    expect(onRemove).toHaveBeenCalledOnce();
    rerender(<FilterTags tags={[]} />);
    expect(container.innerHTML).toBe('');
  });
});
