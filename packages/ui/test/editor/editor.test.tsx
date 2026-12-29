import { LocaleProvider } from '@ismou-workspace/translations/react';
import { TextBIcon } from '@phosphor-icons/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type Block,
  cursorTint,
  Editor,
  NamedCursors,
  NotePage,
  SlashMenu,
  Versions,
} from '../../src/editor/index.ts';

afterEach(cleanup);

const at = { top: 100, bottom: 128, left: 20 };

describe('Editor', () => {
  it('shows the bubble only with a selection, and keeps the words selected', () => {
    const onSelect = vi.fn();
    const formats = [{ id: 'bold', label: 'Bold', icon: TextBIcon, onSelect }];
    const { rerender } = render(<Editor formats={formats}>Text</Editor>);
    expect(screen.queryByRole('toolbar')).toBeNull();

    rerender(
      <Editor formats={formats} selection={at}>
        Text
      </Editor>,
    );
    const bold = screen.getByRole('button', { name: 'Bold' });
    expect(fireEvent.pointerDown(bold)).toBe(false);
    fireEvent.click(bold);
    expect(onSelect).toHaveBeenCalled();
  });

  it('highlights in one of six tints, or none, moving with the arrows', () => {
    const onPick = vi.fn();
    render(
      <Editor
        selection={at}
        formats={[{ id: 'bold', label: 'Bold', icon: TextBIcon, onSelect: vi.fn() }]}
        highlight={{ onPick }}
      >
        Text
      </Editor>,
    );
    screen.getByRole('button', { name: 'Bold' }).focus();
    fireEvent.keyDown(screen.getByRole('toolbar'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Highlight' }));
    fireEvent.click(screen.getByRole('button', { name: 'Highlight' }));
    fireEvent.click(screen.getByRole('button', { name: 'Highlight in mint' }));
    expect(onPick).toHaveBeenCalledWith('mint');
    expect(screen.getByRole('button', { name: 'Bold' })).toBeTruthy();
  });
});

describe('Editor bubble', () => {
  it('stands above the words, even at the top of the editor', () => {
    const formats = [{ id: 'bold', label: 'Bold', icon: TextBIcon, onSelect: vi.fn() }];
    render(
      <Editor formats={formats} selection={{ top: 0, bottom: 28, left: 20 }}>
        Text
      </Editor>,
    );
    const bubble = screen.getByRole('toolbar');
    expect(bubble.style.getPropertyValue('--bubble-y')).toBe('-52px');
  });

  it('puts highlight after the format it is named for, last without a name', () => {
    const formats = [
      { id: 'bold', label: 'Bold', icon: TextBIcon, onSelect: vi.fn() },
      { id: 'italic', label: 'Italic', icon: TextBIcon, onSelect: vi.fn() },
    ];
    const { unmount } = render(
      <Editor selection={at} formats={formats} highlight={{ onPick: vi.fn(), after: 'bold' }}>
        Text
      </Editor>,
    );
    const named = [...screen.getByRole('toolbar').querySelectorAll('button')].map((button) =>
      button.getAttribute('aria-label'),
    );
    expect(named).toEqual(['Bold', 'Highlight', 'Italic']);
    unmount();
    render(
      <Editor selection={at} formats={formats} highlight={{ onPick: vi.fn() }}>
        Text
      </Editor>,
    );
    const last = [...screen.getByRole('toolbar').querySelectorAll('button')].map((button) =>
      button.getAttribute('aria-label'),
    );
    expect(last).toEqual(['Bold', 'Italic', 'Highlight']);
  });
});

describe('SlashMenu', () => {
  const blocks: Block[] = [
    { id: 'title', label: 'Title', icon: TextBIcon, family: 'text', typed: '#' },
    { id: 'quote', label: 'Quote', icon: TextBIcon, family: 'text' },
    { id: 'list', label: 'List', icon: TextBIcon, family: 'lists' },
  ];

  it('heads each family once, marks the active block and picks without taking the focus', () => {
    const onPick = vi.fn();
    render(<SlashMenu blocks={blocks} active={1} onPick={onPick} />);
    expect(screen.getAllByRole('presentation', { hidden: true })).toBeTruthy();
    expect(screen.getAllByText('Text')).toHaveLength(1);
    expect(screen.getByRole('option', { name: 'Quote' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    const list = screen.getByRole('option', { name: 'List' });
    expect(fireEvent.pointerDown(list)).toBe(false);
    fireEvent.click(list);
    expect(onPick).toHaveBeenCalledWith(blocks[2]);
  });

  it('says when nothing matches, in the language spoken', () => {
    render(
      <LocaleProvider locale="fr">
        <SlashMenu blocks={[]} active={0} onPick={vi.fn()} />
      </LocaleProvider>,
    );
    expect(screen.getByRole('status').textContent).toBe('Aucun bloc ne correspond');
  });
});

describe('NamedCursors', () => {
  it('gives the six tints in turn', () => {
    expect([0, 1, 6].map(cursorTint)).toEqual(['mint', 'blue', 'mint']);
  });

  it('names a cursor', () => {
    render(<NamedCursors.Caret name="Camille" tint="mint" writing />);
    expect(screen.getByRole('img', { name: 'Camille’s cursor' }).textContent).toBe('Camille');
  });
});

describe('Versions', () => {
  it('marks the version shown and opens another', () => {
    const onSelect = vi.fn();
    render(
      <Versions
        versions={[
          { id: 'a', when: 'Now', detail: 'You' },
          { id: 'b', when: 'Sunday', detail: 'Mum' },
        ]}
        selected="a"
        onSelect={onSelect}
      >
        Then
      </Versions>,
    );
    expect(screen.getByText('Now').closest('li')?.getAttribute('aria-current')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Sunday/ }));
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('offers to try again when the history could not be read', () => {
    const onRetry = vi.fn();
    render(
      <Versions versions={[]} selected="" onSelect={vi.fn()} status="failed" onRetry={onRetry} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('NotePage', () => {
  it('ticks a line, and only when it may', () => {
    const onCheckedChange = vi.fn();
    render(
      <NotePage>
        <NotePage.Item label="Tent" checked={false} onCheckedChange={onCheckedChange}>
          Tent
        </NotePage.Item>
        <NotePage.Item label="Pegs" checked>
          Pegs
        </NotePage.Item>
      </NotePage>,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Done: Tent' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('checkbox', { name: 'Done: Pegs' })).toHaveProperty('disabled', true);
  });
});
