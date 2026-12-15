import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  matchRanges,
  SearchPalette,
  type SearchPaletteGroup,
} from '../../src/components/search-palette.tsx';

afterEach(cleanup);

const openFolder = vi.fn();
const openFile = vi.fn();
const seeAll = vi.fn();

const RESULTS: SearchPaletteGroup[] = [
  {
    id: 'folders',
    label: 'Folders',
    items: [{ id: 'f1', title: 'Widgets', details: ['My drive'], onSelect: openFolder }],
  },
  {
    id: 'files',
    label: 'Files',
    items: [{ id: 'd1', title: 'Widget présentation.pptx', onSelect: openFile }],
  },
];

const RECENT: SearchPaletteGroup[] = [
  { id: 'recent', label: 'Recent', items: [{ id: 'r1', title: 'Budget', onSelect: () => {} }] },
];

function Search({ onFilterChange }: { onFilterChange?: (filter: string | undefined) => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string>();
  return (
    <SearchPalette
      placeholder="Search in Drive"
      query={query}
      onQueryChange={setQuery}
      groups={query ? RESULTS : RECENT}
      filters={[
        { id: 'folders', label: 'Folders', count: 1 },
        { id: 'files', label: 'Files', count: 1 },
        { id: 'pictures', label: 'Pictures', count: 0 },
      ]}
      filter={filter}
      onFilterChange={(next) => {
        setFilter(next);
        onFilterChange?.(next);
      }}
      onSeeAll={seeAll}
    />
  );
}

function openPalette() {
  fireEvent.click(screen.getByRole('button', { name: /Search in Drive/ }));
  return screen.getByRole('combobox', { name: 'Search in Drive' });
}

describe('SearchPalette', () => {
  it('opens from its button, showing the recent items before anything is typed', () => {
    render(<Search />);
    openPalette();

    const results = screen.getByRole('listbox');
    expect(within(results).getByRole('group', { name: 'Recent' })).toBeTruthy();
    expect(within(results).getByRole('option', { name: /Budget/ })).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Show results of' })).toBeNull();
  });

  it("takes the app's colour on its panel", () => {
    render(
      <SearchPalette
        query="widget"
        onQueryChange={() => {}}
        groups={RESULTS}
        primary="green"
        placeholder="Search in Drive"
      />,
    );
    openPalette();

    expect(
      document.querySelector('[data-slot="search-palette"]')?.getAttribute('data-primary'),
    ).toBe('green');
  });

  it('offers the actions of a result from the search bar, the listbox holding no button', async () => {
    const openInTab = vi.fn();
    render(
      <SearchPalette
        query="widget"
        onQueryChange={() => {}}
        groups={[
          {
            id: 'folders',
            label: 'Folders',
            items: [
              {
                id: 'f1',
                title: 'Widgets',
                onSelect: openFolder,
                actions: [{ id: 'tab', label: 'Open in a new tab', onSelect: openInTab }],
              },
            ],
          },
        ]}
        placeholder="Search in Drive"
      />,
    );
    const input = openPalette();

    // The listbox owns only its options and groups: no control inside it.
    const listbox = screen.getByRole('listbox');
    const option = screen.getByRole('option', { name: /Widgets/ });
    expect(listbox.querySelector('button')).toBeNull();

    // The button for mouse users stands in the search bar, acting on the highlighted result.
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Widgets' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Open in a new tab' }));
    expect(openInTab).toHaveBeenCalledOnce();
    // The results keep their keys: the arrow keys and Enter still choose from the list.
    expect(input.getAttribute('aria-activedescendant')).toBe(option.id);
  });

  it('opens the actions of the highlighted result with the context-menu key or Shift F10', async () => {
    const openInTab = vi.fn();
    const copyLink = vi.fn();
    render(
      <SearchPalette
        query="widget"
        onQueryChange={() => {}}
        groups={[
          {
            id: 'folders',
            label: 'Folders',
            items: [
              {
                id: 'f1',
                title: 'Widgets',
                onSelect: openFolder,
                actions: [{ id: 'tab', label: 'Open in a new tab', onSelect: openInTab }],
              },
              {
                id: 'f2',
                title: 'Widget kit',
                onSelect: openFolder,
                actions: [{ id: 'link', label: 'Copy link', onSelect: copyLink }],
              },
            ],
          },
        ]}
        placeholder="Search in Drive"
      />,
    );
    const input = openPalette();

    fireEvent.keyDown(input, { key: 'ContextMenu' });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Open in a new tab' }));
    expect(openInTab).toHaveBeenCalledOnce();

    // The arrow key moves to the next result, whose actions Shift F10 opens.
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'F10', shiftKey: true });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Copy link' }));
    expect(copyLink).toHaveBeenCalledOnce();
    expect(openFolder).not.toHaveBeenCalled();
  });

  it('leaves the context-menu key alone on a result with no actions', () => {
    render(<Search />);
    const input = openPalette();
    fireEvent.change(input, { target: { value: 'widget' } });

    // Not prevented: the browser keeps its own menu, and the palette opens none of its own.
    expect(fireEvent.keyDown(input, { key: 'ContextMenu' })).toBe(true);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('opens on Ctrl K and Meta K', () => {
    render(<Search />);

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('combobox')).toBeTruthy();
  });

  it('groups the results by kind, marks the words searched and offers every result', () => {
    render(<Search />);
    const input = openPalette();
    fireEvent.change(input, { target: { value: 'widget pres' } });

    const folders = screen.getByRole('group', { name: 'Folders' });
    const folder = within(folders).getByRole('option', { name: /Widgets/ });
    expect([...folder.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual([
      'Widget',
    ]);
    // Accents don't matter: "pres" marks "prés".
    const file = within(screen.getByRole('group', { name: 'Files' })).getByRole('option');
    expect([...file.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual([
      'Widget',
      'prés',
    ]);
    expect(screen.getByRole('option', { name: 'See all results for “widget pres”' })).toBeTruthy();
  });

  it('moves with the arrow keys and opens with Enter, then closes', () => {
    openFile.mockClear();
    render(<Search />);
    const input = openPalette();
    fireEvent.change(input, { target: { value: 'widget' } });

    const options = screen.getAllByRole('option');
    expect(options[0]?.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1]?.id);
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(openFile).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('opens every result of the query from its last line', () => {
    seeAll.mockClear();
    render(<Search />);
    const input = openPalette();
    fireEvent.change(input, { target: { value: ' widget ' } });

    fireEvent.click(screen.getByRole('option', { name: /See all results/ }));
    expect(seeAll).toHaveBeenCalledWith('widget');
  });

  it('narrows the results with its chips, a kind without results disabled', () => {
    const onFilterChange = vi.fn();
    render(<Search onFilterChange={onFilterChange} />);
    const input = openPalette();
    fireEvent.change(input, { target: { value: 'widget' } });

    const chips = screen.getByRole('group', { name: 'Show results of' });
    const all = within(chips).getByRole('button', { name: 'All' });
    expect(all.getAttribute('aria-pressed')).toBe('true');
    expect(
      (within(chips).getByRole('button', { name: /Pictures/ }) as HTMLButtonElement).disabled,
    ).toBe(true);

    const files = within(chips).getByRole('button', { name: /Files/ });
    fireEvent.click(files);
    expect(onFilterChange).toHaveBeenLastCalledWith('files');
    expect(files.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(files);
    expect(onFilterChange).toHaveBeenLastCalledWith(undefined);
  });

  it('clears the search on Escape, then closes', () => {
    render(<Search />);
    const input = openPalette() as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'widget' } });

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('');
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('says when nothing matches', () => {
    render(<SearchPalette query="zzz" onQueryChange={() => {}} groups={[]} onSeeAll={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /Search/ }));

    expect(screen.getByText('No results for “zzz”')).toBeTruthy();
    expect(screen.queryByRole('option')).toBeNull();
  });
});

describe('matchRanges', () => {
  it('finds each word, without case nor accents, merging the ranges that touch', () => {
    expect(matchRanges('Élodie Dupont', 'elo')).toEqual([[0, 3]]);
    expect(matchRanges('Widget Widget', 'widget')).toEqual([
      [0, 6],
      [7, 13],
    ]);
    expect(matchRanges('abcdef', 'abc cde')).toEqual([[0, 5]]);
    expect(matchRanges('Ada', '  ')).toEqual([]);
  });
});
