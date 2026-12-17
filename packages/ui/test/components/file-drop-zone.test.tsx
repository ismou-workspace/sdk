import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type PickedFile, useFilePicker } from '../../src/components/file-drop-zone.tsx';

afterEach(cleanup);

function Picker({
  onPick,
  directory,
}: {
  onPick: (files: PickedFile[]) => void;
  directory?: boolean;
}) {
  const { input } = useFilePicker({ onPick, directory });
  return input;
}

function fileAt(name: string, relativePath: string): File {
  const file = new File(['x'], name);
  Object.defineProperty(file, 'webkitRelativePath', { value: relativePath });
  return file;
}

describe('useFilePicker', () => {
  it('tells the folders each picked file sits in, none for a lone file', () => {
    const onPick = vi.fn();
    const { container } = render(<Picker onPick={onPick} directory />);
    const input = container.querySelector('input') as HTMLInputElement;
    const files = [
      fileAt('a.jpg', 'Photos/2024/a.jpg'),
      fileAt('b.txt', ''),
      fileAt('c.txt', 'c.txt'),
    ];

    fireEvent.change(input, { target: { files } });

    const picked = onPick.mock.calls[0]?.[0] as PickedFile[];
    expect(picked.map(({ file, folders }) => [file.name, folders])).toEqual([
      ['a.jpg', ['Photos', '2024']],
      ['b.txt', []],
      ['c.txt', []],
    ]);
    expect(input.hasAttribute('webkitdirectory')).toBe(true);
  });

  it('ignores an empty pick (a cancelled dialog) and picks files, not folders, by default', () => {
    const onPick = vi.fn();
    const { container } = render(<Picker onPick={onPick} />);
    const input = container.querySelector('input') as HTMLInputElement;

    fireEvent.change(input, { target: { files: [] } });

    expect(onPick).not.toHaveBeenCalled();
    expect(input.hasAttribute('webkitdirectory')).toBe(false);
  });
});
