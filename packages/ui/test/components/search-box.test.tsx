import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type * as React from 'react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SearchBox } from '../../src/components/search-box.tsx';

afterEach(cleanup);

function ControlledSearch({ onSubmit }: { onSubmit?: (value: string) => void }) {
  const [value, setValue] = useState('');
  return <SearchBox value={value} onValueChange={setValue} onSubmit={onSubmit} shortcut />;
}

describe('SearchBox', () => {
  it('has no surface of its own when bare', () => {
    render(<SearchBox bare value="" onValueChange={() => {}} />);
    const input = screen.getByRole('searchbox');
    expect(input.className).toContain('bg-transparent');
    expect(input.className).not.toContain('rounded-2xl');
  });

  it('is a controlled search input', () => {
    render(<ControlledSearch />);
    const input = screen.getByRole('searchbox', { name: 'Search' }) as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'ada' } });

    expect(input.value).toBe('ada');
  });

  it('focuses on Ctrl K and Meta K', () => {
    render(<ControlledSearch />);
    const input = screen.getByRole('searchbox');

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(document.activeElement).toBe(input);

    input.blur();
    fireEvent.keyDown(window, { key: 'K', metaKey: true });
    expect(document.activeElement).toBe(input);
  });

  it('leaves the shortcut to the search palette by default', () => {
    render(<SearchBox value="" onValueChange={() => {}} />);

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    expect(document.activeElement).not.toBe(screen.getByRole('searchbox'));
  });

  it('clears with the clear button and keeps focus', () => {
    render(<ControlledSearch />);
    const input = screen.getByRole('searchbox') as HTMLInputElement;
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();

    fireEvent.change(input, { target: { value: 'ada' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(input.value).toBe('');
    expect(document.activeElement).toBe(input);
  });

  it('clears on Escape and submits on Enter', () => {
    const onSubmit = vi.fn();
    render(<ControlledSearch onSubmit={onSubmit} />);
    const input = screen.getByRole('searchbox') as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'grace' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledWith('grace');

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('');
  });

  it('forwards key presses, and skips its own handling when the caller prevents it', () => {
    const onSubmit = vi.fn();
    const onKeyDown = vi.fn((event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowDown' || event.key === 'Enter') event.preventDefault();
    });
    render(
      <SearchBox value="ada" onValueChange={() => {}} onSubmit={onSubmit} onKeyDown={onKeyDown} />,
    );
    const input = screen.getByRole('searchbox');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onKeyDown).toHaveBeenCalledTimes(2);
    expect(onKeyDown.mock.calls[0]?.[0].key).toBe('ArrowDown');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
