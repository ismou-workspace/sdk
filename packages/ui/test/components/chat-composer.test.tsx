import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatComposer } from '../../src/components/chat-composer.tsx';

afterEach(cleanup);

function renderComposer(props: Partial<React.ComponentProps<typeof ChatComposer>> = {}) {
  const onSubmit = vi.fn();
  const onStop = vi.fn();
  render(
    <ChatComposer
      value="Hello"
      onValueChange={() => {}}
      onSubmit={onSubmit}
      onStop={onStop}
      placeholder="Message"
      {...props}
    />,
  );
  return { onSubmit, onStop, input: screen.getByPlaceholderText('Message') };
}

describe('ChatComposer', () => {
  it('sends with Enter, and starts a new line with Shift+Enter', () => {
    const { onSubmit, input } = renderComposer();

    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('sends nothing while the text is empty', () => {
    const { onSubmit, input } = renderComposer({ value: '   ' });

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Send' })).toHaveProperty('disabled', true);
  });

  it('offers to stop the answer being written instead of sending', () => {
    const { onSubmit, onStop, input } = renderComposer({ running: true });

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledOnce();
  });

  it('hands pasted files over instead of pasting them as text', () => {
    const onPasteFiles = vi.fn();
    const { input } = renderComposer({ onPasteFiles });
    const file = new File(['png'], 'shot.png', { type: 'image/png' });

    fireEvent.paste(input, { clipboardData: { files: [file] } });
    expect(onPasteFiles).toHaveBeenCalledWith([file]);
  });
});
