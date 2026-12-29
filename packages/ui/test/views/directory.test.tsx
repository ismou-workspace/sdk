import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SelectionBar } from '../../src/act/selection-bar.tsx';
import { Directory } from '../../src/views/directory.tsx';
import { PersonPage } from '../../src/views/person-page.tsx';

afterEach(cleanup);

const pick = (choosing: boolean) => ({ picked: false, choosing, onPick: vi.fn() });

describe('Directory', () => {
  it('opens a row, or picks it with Ctrl or while choosing', () => {
    const onOpen = vi.fn();
    const selection = pick(false);
    render(<Directory entries={[{ id: 'a', name: 'Ada', onOpen, selection }]} />);
    const row = screen.getByRole('button', { name: 'Ada' });
    fireEvent.click(row);
    expect(onOpen).toHaveBeenCalledTimes(1);
    fireEvent.click(row, { ctrlKey: true });
    expect(selection.onPick).toHaveBeenCalled();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('files by the sort name, and titles the groups given instead', () => {
    render(
      <Directory entries={[{ id: 'a', name: 'Ada Byron', sortName: 'Byron', onOpen() {} }]} />,
    );
    expect(screen.getByRole('heading', { name: 'B' })).toBeDefined();
    cleanup();
    render(
      <Directory
        entries={[]}
        groups={[{ id: 'today', title: 'Today', entries: [{ id: 'a', name: 'Ada', onOpen() {} }] }]}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Today1' })).toBeDefined();
  });
});

describe('Directory shapes', () => {
  it('draws one flat list, in the order given, with no letters', () => {
    const { container } = render(
      <Directory
        flat
        entries={[
          { id: 'b', name: 'Bea', onOpen() {} },
          { id: 'a', name: 'Ada', onOpen() {} },
        ]}
      />,
    );
    expect(container.querySelectorAll('h3')).toHaveLength(0);
    const names = screen.getAllByRole('button').map((button) => button.textContent);
    expect(names).toEqual(['Bea', 'Ada']);
  });

  it('keeps the second line ink on a tinted page, and the letters at the left', () => {
    const { container } = render(
      <Directory entries={[{ id: 'a', name: 'Ada', phone: '01 02', onOpen() {} }]} />,
    );
    expect(container.querySelector('small')?.className).toContain('on-light:text-ink');
    expect(container.querySelector('h3')?.className).toContain('pt-4.5');
  });
});

describe('PersonPage', () => {
  it('has a pencil on lines that can be edited, and says when there is none', () => {
    const onEdit = vi.fn();
    render(<PersonPage name="Ada" lines={[{ label: 'Phone', value: '01', onEdit }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit: Phone' }));
    expect(onEdit).toHaveBeenCalled();
    cleanup();
    render(<PersonPage name="Ada" lines={[]} empty="No details yet" />);
    expect(screen.getByText('No details yet')).toBeDefined();
  });
});

describe('SelectionBar', () => {
  it('opens an action’s own list instead of acting', async () => {
    const onAct = vi.fn();
    render(
      <SelectionBar
        count={2}
        onDone={() => {}}
        actions={[{ id: 'labels', label: 'Labels', onAct, items: [{ id: 'a', label: 'Family' }] }]}
      />,
    );
    fireEvent.keyDown(screen.getByRole('button', { name: 'Labels' }), { key: 'Enter' });
    expect(await screen.findByRole('menuitem', { name: 'Family' })).toBeDefined();
    expect(onAct).not.toHaveBeenCalled();
  });
});
