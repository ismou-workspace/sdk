import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditLine } from '../../src/input/edit-line.tsx';

afterEach(cleanup);

const kinds = [
  { value: 'mobile', label: 'Mobile' },
  { value: 'custom', label: 'Custom…' },
];

const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Phone' });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const enter = () => act(async () => void fireEvent.keyDown(field(), { key: 'Enter' }));

function show(props: Partial<Parameters<typeof EditLine>[0]> = {}) {
  const onKeep = vi.fn();
  const onClose = vi.fn();
  render(
    <EditLine
      label="Phone"
      value="01"
      kinds={kinds}
      kind="mobile"
      onKeep={onKeep}
      onClose={onClose}
      onRemove={vi.fn()}
      {...props}
    />,
  );
  return { onKeep, onClose };
}

describe('EditLine', () => {
  it('keeps what was written on Enter, then closes', async () => {
    const { onKeep, onClose } = show();
    type(' 02 ');
    await enter();
    expect(onKeep).toHaveBeenCalledWith({ value: '02', kind: 'mobile', words: '' });
    expect(onClose).toHaveBeenCalled();
  });

  it('closes without keeping what didn’t change, and on Escape', async () => {
    const same = show();
    await enter();
    expect(same.onKeep).not.toHaveBeenCalled();
    expect(same.onClose).toHaveBeenCalled();
    cleanup();
    const left = show();
    type('03');
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(left.onKeep).not.toHaveBeenCalled();
    expect(left.onClose).toHaveBeenCalled();
  });

  it('keeps the text and offers to try again when it couldn’t be saved', async () => {
    const onKeep = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('No answer.'), { retry: true }));
    const { onClose } = show({ onKeep });
    type('04');
    await enter();
    expect(screen.getByRole('alert').textContent).toContain('No answer.');
    expect(field().value).toBe('04');
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Try again' })));
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps on leaving the line', async () => {
    const { onKeep } = show();
    type('05');
    await act(async () => {
      field().blur();
      await new Promise((settle) => setTimeout(settle));
    });
    expect(onKeep).toHaveBeenCalled();
  });

  it('takes the words of one’s own kind', async () => {
    const { onKeep } = show({ kind: 'custom', own: { kind: 'custom', words: 'Boat' } });
    const words = screen.getByRole<HTMLInputElement>('textbox', { name: 'Custom type' });
    fireEvent.change(words, { target: { value: 'Barge' } });
    await enter();
    expect(onKeep).toHaveBeenCalledWith({ value: '01', kind: 'custom', words: 'Barge' });
  });
});
