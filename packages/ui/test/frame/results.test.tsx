import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type ResultGroup, Results, useResultsKeys } from '../../src/frame/results.tsx';

afterEach(cleanup);

const groups: ResultGroup[] = [
  {
    id: 'drive',
    results: Array.from({ length: 7 }, (_, index) => ({
      id: `${index}`,
      title: `File ${index}`,
      media: { kind: 'document' as const },
    })),
  },
];

function Demo({ onOpen, onAsk }: { onOpen: () => void; onAsk: () => void }) {
  const keys = useResultsKeys({ query: 'fi', groups, onOpen, onAsk });
  return (
    <>
      <input aria-label="Search" onKeyDown={keys.onKeyDown} />
      <Results query="fi" groups={groups} selected={keys.selected} onOpen={onOpen} onAsk={onAsk} />
    </>
  );
}

describe('Results', () => {
  it('shows 5 an app, asking her last', () => {
    render(<Demo onOpen={() => {}} onAsk={() => {}} />);
    const rows = screen.getAllByRole('option');
    expect(rows).toHaveLength(6);
    expect(rows.at(-1)?.textContent).toContain('Ask Artemis “fi”');
  });

  it('opens the chosen row with Enter, and asks her with Ctrl Enter', () => {
    const onOpen = vi.fn();
    const onAsk = vi.fn();
    render(<Demo onOpen={onOpen} onAsk={onAsk} />);
    const field = screen.getByRole('textbox');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ title: 'File 1' }));
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true });
    expect(onAsk).toHaveBeenCalledWith('fi');
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onAsk).toHaveBeenCalledTimes(2);
  });
});
