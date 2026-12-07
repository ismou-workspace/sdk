import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PickerDialog, type PickerOption } from '../../src/components/picker-dialog.tsx';

afterEach(cleanup);

const OPTIONS: PickerOption[] = [
  { id: 'a', title: 'Lunch with Ada' },
  { id: 'b', title: 'Review' },
  { id: 'c', title: 'Standup' },
];

function Picker({
  options,
  onConfirm = () => {},
  max,
}: {
  options: PickerOption[] | undefined;
  onConfirm?: (ids: string[]) => void;
  max?: number;
}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  return (
    <PickerDialog
      open
      onOpenChange={() => {}}
      title="Add events"
      search={search}
      onSearchChange={setSearch}
      searchLabel="Search events"
      options={options}
      selected={selected}
      onSelectedChange={(id, on) => {
        const next = new Set(selected);
        if (on) next.add(id);
        else next.delete(id);
        setSelected(next);
      }}
      max={max}
      emptyText="Nothing matches."
      confirmLabel={selected.size ? `Add ${selected.size}` : 'Add'}
      onConfirm={() => onConfirm([...selected])}
    />
  );
}

describe('PickerDialog', () => {
  it('ticks several rows and answers them', () => {
    const onConfirm = vi.fn();
    render(<Picker options={OPTIONS} onConfirm={onConfirm} />);
    expect((screen.getByRole('button', { name: 'Add' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Lunch with Ada' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Standup' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 2' }));

    expect(onConfirm).toHaveBeenCalledWith(['a', 'c']);
  });

  it('stops at its maximum', () => {
    render(<Picker options={OPTIONS} max={1} />);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Review' }));

    expect((screen.getByRole('checkbox', { name: 'Standup' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect((screen.getByRole('checkbox', { name: 'Review' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it('says when it loads, and when nothing matches', () => {
    const { rerender } = render(<Picker options={undefined} />);
    expect(screen.getByLabelText('Loading')).toBeTruthy();

    rerender(<Picker options={[]} />);
    expect(screen.getByText('Nothing matches.')).toBeTruthy();
    expect(screen.getByRole('searchbox', { name: 'Search events' })).toBeTruthy();
  });
});
