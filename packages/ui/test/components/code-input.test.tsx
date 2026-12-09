import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CodeInput } from '../../src/components/code-input.tsx';

function Harness({ onComplete }: { onComplete: (code: string) => void }) {
  const [value, setValue] = useState('');
  return <CodeInput aria-label="PIN" value={value} onChange={setValue} onComplete={onComplete} />;
}

const boxes = () => screen.getAllByRole('textbox') as HTMLInputElement[];

describe('CodeInput', () => {
  afterEach(cleanup);

  it('moves to the next box as digits are typed, and completes on the last', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);

    for (const [index, digit] of [...'12345'].entries()) {
      fireEvent.change(boxes()[index] as HTMLInputElement, { target: { value: digit } });
    }
    expect(document.activeElement).toBe(boxes()[5]);
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.change(boxes()[5] as HTMLInputElement, { target: { value: '6' } });

    expect(onComplete).toHaveBeenCalledWith('123456');
    expect(boxes().map((box) => box.value)).toEqual([...'123456']);
  });

  it('fills the boxes from a pasted code, ignoring what is no digit', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);

    fireEvent.paste(boxes()[0] as HTMLInputElement, {
      clipboardData: { getData: () => '123 456' },
    });

    expect(onComplete).toHaveBeenCalledWith('123456');
  });

  it('ignores letters, and goes back a box on Backspace', () => {
    render(<Harness onComplete={() => {}} />);

    fireEvent.change(boxes()[0] as HTMLInputElement, { target: { value: 'a' } });
    expect(boxes()[0]?.value).toBe('');
    fireEvent.change(boxes()[0] as HTMLInputElement, { target: { value: '7' } });
    fireEvent.keyDown(boxes()[1] as HTMLInputElement, { key: 'Backspace' });

    expect(boxes()[0]?.value).toBe('');
    expect(document.activeElement).toBe(boxes()[0]);
  });

  it('shows dots for a PIN', () => {
    const { container } = render(
      <CodeInput aria-label="PIN" masked value="12" onChange={() => {}} />,
    );

    expect(container.querySelectorAll('input[type=password]')).toHaveLength(6);
  });
});
