import { cleanup, fireEvent, render, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Drop, toPickedFile, useFilePicker } from '../../src/act/drop.tsx';

afterEach(cleanup);

describe('toPickedFile', () => {
  it('keeps the folders a file sits in', () => {
    const file = Object.assign(new File([], 'a.jpg'), { relativePath: '/Photos/August/a.jpg' });
    expect(toPickedFile(file).folders).toEqual(['Photos', 'August']);
    expect(toPickedFile(new File([], 'b.jpg')).folders).toEqual([]);
  });
});

describe('useFilePicker', () => {
  it('gives the files picked, and lets the same ones be picked again', () => {
    const onPick = vi.fn();
    const { result } = renderHook(() => useFilePicker({ onPick }));
    const { container } = render(result.current.input);
    const input = container.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File([], 'a.txt')] } });
    expect(onPick.mock.calls[0]?.[0]).toHaveLength(1);
    expect(input.value).toBe('');
  });
});

describe('Drop', () => {
  it('says its title alone when there is no place to write', () => {
    const { container } = render(<Drop />);
    expect(container.textContent).toBe('Drop here');
  });
});
