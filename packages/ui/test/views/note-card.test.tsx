import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NoteCard } from '../../src/index.ts';

describe('a note card', () => {
  it('is a link to the note, with its pin, its foot and what is left of its list', () => {
    const open = vi.fn();
    render(
      <NoteCard
        title="Shopping"
        href="/notes/o/n"
        onOpen={open}
        pinned="Pinned"
        items={[{ id: '0', label: 'Cream', done: false }]}
        more="2 more"
        foot={{ text: 'From Tom' }}
      />,
    );
    const link = screen.getByRole('link', { name: /Shopping/ });
    expect(link.getAttribute('href')).toBe('/notes/o/n');
    expect(screen.getByRole('img', { name: 'Pinned' })).toBeTruthy();
    expect(screen.getByText('2 more')).toBeTruthy();
    expect(screen.getByText('From Tom')).toBeTruthy();
    fireEvent.click(link);
    expect(open).toHaveBeenCalled();
  });

  it('is chosen instead of opened while choosing', () => {
    const open = vi.fn();
    const onPick = vi.fn();
    render(
      <NoteCard
        title="Plans"
        onOpen={open}
        selection={{ picked: false, choosing: true, onPick }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Plans' }));
    expect(onPick).toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});
