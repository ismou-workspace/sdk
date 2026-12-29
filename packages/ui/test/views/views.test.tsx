import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createItems } from '../../src/views/create-menu.tsx';
import { InlineReply } from '../../src/views/inline-reply.tsx';
import { MonthGrid } from '../../src/views/month-grid.tsx';
import { SearchFacets } from '../../src/views/search-facets.tsx';
import { TrashHead } from '../../src/views/trash-head.tsx';
import { Sheet, Viewer } from '../../src/views/viewer.tsx';
import { Wall } from '../../src/views/wall.tsx';

// jsdom knows the dialog element, not its methods, and measures nothing.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(cleanup);

describe('Wall', () => {
  it('opens by a press, and picks once choosing', () => {
    const onOpen = vi.fn();
    const onPick = vi.fn();
    const item = { id: 'a', name: 'Dune', ratio: 1.5, image: 'a.jpg', onOpen };
    const { rerender } = render(<Wall items={[item]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Dune' }));
    expect(onOpen).toHaveBeenCalledOnce();
    rerender(<Wall items={[{ ...item, selection: { picked: false, choosing: true, onPick } }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Select Dune' }));
    expect(onPick).toHaveBeenCalled();
    expect(onOpen).toHaveBeenCalledOnce();
  });
});

describe('TrashHead', () => {
  it('says how long things are kept, in the preview’s words', () => {
    render(<TrashHead onEmpty={() => {}} />);
    expect(screen.getByText('Items are deleted permanently after 30 days.')).toBeTruthy();
  });

  it('asks before emptying', () => {
    const onEmpty = vi.fn();
    render(<TrashHead onEmpty={onEmpty} />);
    fireEvent.click(screen.getByRole('button', { name: 'Empty trash' }));
    expect(onEmpty).not.toHaveBeenCalled();
    const answers = screen.getAllByRole('button', { name: 'Empty trash' });
    fireEvent.click(answers.at(-1) as HTMLElement);
    expect(onEmpty).toHaveBeenCalledOnce();
  });
});

describe('SearchFacets', () => {
  it('wraps its chips rather than cutting the last one', () => {
    const { container } = render(
      <SearchFacets
        query="holidays"
        onClear={() => {}}
        families={[{ id: 'notes', label: 'Notes', count: 2 }]}
        selected="notes"
        onSelect={() => {}}
      />,
    );
    const chips = container.querySelector('fieldset') as HTMLElement;
    expect(chips.className).toContain('flex-wrap');
    expect(chips.className).not.toContain('overflow-x-auto');
  });

  it('lights one family, and an empty one answers nothing', () => {
    const onSelect = vi.fn();
    render(
      <SearchFacets
        query="holidays"
        onClear={() => {}}
        families={[
          { id: 'all', label: 'All', count: 3 },
          { id: 'sounds', label: 'Sounds', count: 0 },
        ]}
        selected="all"
        onSelect={onSelect}
      />,
    );
    expect(screen.getByRole('button', { name: /^All ?3$/ }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    const empty = screen.getByRole('button', { name: /^Sounds ?0$/ });
    fireEvent.click(empty);
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('InlineReply', () => {
  it('sends on Ctrl Enter, never an empty answer', () => {
    const onSend = vi.fn();
    const props = { onSend, onValueChange: () => {}, onExpand: () => {} };
    const { rerender } = render(<InlineReply value="" {...props} />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', ctrlKey: true });
    expect(onSend).not.toHaveBeenCalled();
    rerender(<InlineReply value="Yes" {...props} />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', ctrlKey: true });
    expect(onSend).toHaveBeenCalledOnce();
  });
});

describe('MonthGrid', () => {
  it('says what a day holds, and opens it', () => {
    const onOpen = vi.fn();
    const days = Array.from({ length: 7 }, (_, index) => new Date(2026, 7, 24 + index));
    render(
      <MonthGrid
        days={days}
        month={7}
        today={days[0] as Date}
        onOpen={onOpen}
        moments={(day) =>
          day.getDate() === 24
            ? ['Vet', 'Pool', 'Eggs'].map((title) => ({ id: title, title, tint: 'mint' as const }))
            : []
        }
      />,
    );
    const day = screen.getByRole('button', { name: 'Monday 24 August: Vet, Pool, Eggs' });
    expect(day.textContent).toBe('24VetPool1 more');
    fireEvent.click(day);
    expect(onOpen).toHaveBeenCalledWith(days[0], false);
  });
});

describe('createItems', () => {
  it('lists what the other apps make, under their names, after the app’s own', () => {
    const own = [{ id: 'upload', label: 'Upload' }];
    expect(createItems(own, [], 'With your apps')).toBe(own);
    expect(
      createItems(own, [{ id: 'doc', label: 'Document', app: 'Office' }], 'With your apps'),
    ).toEqual([
      ...own,
      'line',
      { heading: 'With your apps' },
      { id: 'doc', label: 'Document', hint: 'Office' },
    ]);
  });
});

describe('Viewer', () => {
  const items = ['one', 'two'].map((id) => ({
    id,
    name: `${id}.zip`,
    contentType: 'application/zip',
    source: `/files/${id}`,
  }));

  it('goes on with the arrows, round, and offers to download what it cannot show', () => {
    const onIndexChange = vi.fn();
    const onClose = vi.fn();
    render(<Viewer items={items} index={0} onIndexChange={onIndexChange} onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'one.zip' });
    expect(screen.getByRole('link', { name: 'Download' }).getAttribute('href')).toBe('/files/one');
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(onIndexChange).toHaveBeenCalledWith(1);
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('is nothing while closed', () => {
    render(<Viewer items={items} index={null} onIndexChange={() => {}} onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says under the name the date only, not where it is among the others', () => {
    const dated = items.map((item) => ({ ...item, detail: '16 August' }));
    render(<Viewer items={dated} index={0} onIndexChange={() => {}} onClose={() => {}} />);
    expect(screen.getByText('16 August')).toBeTruthy();
    expect(screen.queryByText('1 of 2')).toBeNull();
  });
});

describe('Sheet', () => {
  it('is the viewer’s one white sheet, on which an app puts its document', () => {
    const { container } = render(<Sheet>Mulberry tart</Sheet>);
    const sheet = container.firstElementChild as HTMLElement;
    expect(sheet.hasAttribute('data-surface')).toBe(true);
    expect(sheet.className).toContain('shadow-paper');
    expect(sheet.className).toContain('max-w-170');
    expect(screen.getByText('Mulberry tart')).toBeTruthy();
  });
});
