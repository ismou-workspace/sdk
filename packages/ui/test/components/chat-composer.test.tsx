import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatComposer } from '../../src/components/chat-composer.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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
  return { onSubmit, onStop, input: screen.getByRole('textbox') };
}

describe('ChatComposer', () => {
  it('sends with Enter, and starts a new line with Shift+Enter', () => {
    const { onSubmit, input } = renderComposer();

    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('takes the focus each time it is asked for it', () => {
    const props = {
      value: '',
      onValueChange: () => {},
      onSubmit: () => {},
      placeholder: 'Message',
    };
    const { rerender } = render(<ChatComposer {...props} />);
    const input = screen.getByPlaceholderText('Message');
    expect(document.activeElement).not.toBe(input);

    rerender(<ChatComposer {...props} focusRequest={1} />);
    expect(document.activeElement).toBe(input);
    input.blur();
    rerender(<ChatComposer {...props} focusRequest={2} />);
    expect(document.activeElement).toBe(input);
  });

  it('draws its send button with the icon it is given', () => {
    renderComposer({ sendIcon: <svg data-testid="send-icon" /> });

    const send = screen.getByRole('button', { name: 'Send' });
    expect(send.querySelector('[data-testid="send-icon"]')).not.toBeNull();
  });

  it('sends nothing while the text is empty', () => {
    const { onSubmit, input } = renderComposer({ value: '   ' });

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Send' })).toHaveProperty('disabled', true);
  });

  it('offers to stop the answer being written when there is no text', () => {
    const { onSubmit, onStop, input } = renderComposer({ value: '', running: true });

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledOnce();
  });

  it('sends while the answer is written as soon as there is text, instead of stopping it', () => {
    const { onSubmit, onStop, input } = renderComposer({ value: 'Also this', running: true });

    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toHaveProperty('disabled', false);

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledOnce();
    fireEvent.click(send);
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onStop).not.toHaveBeenCalled();
  });

  it('goes back to stopping when the text is cleared while the answer is written', () => {
    const props = { onValueChange: () => {}, onSubmit: vi.fn(), onStop: vi.fn(), running: true };
    const { rerender } = render(<ChatComposer {...props} value="Typing" />);
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();

    rerender(<ChatComposer {...props} value="" />);
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(props.onStop).toHaveBeenCalledOnce();
  });

  it('lays out as one line, its icon kept while the answer is written', () => {
    const { input } = renderComposer({ layout: 'bar', icon: <svg data-testid="icon" /> });

    const form = input.closest('form') as HTMLFormElement;
    expect(form.dataset.layout).toBe('bar');
    expect(screen.getByTestId('icon')).toBeTruthy();
    cleanup();

    // The icon shows the answer being written itself (a thinking mascot).
    renderComposer({ layout: 'bar', icon: <svg data-testid="icon" />, value: '', running: true });
    expect(screen.getByTestId('icon')).toBeTruthy();
    expect(screen.queryByRole('status', { hidden: true })).toBeNull();
    cleanup();

    // Without an icon, a spinner stands for it; the busy form says it, the spinner is only seen.
    renderComposer({ layout: 'bar', value: '', running: true });
    expect(screen.getByRole('status', { hidden: true })).toBeTruthy();
    expect(screen.getByRole('textbox').closest('form')?.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('button', { name: 'Stop' })).toBeTruthy();
  });

  it('makes a bar wait for its answer: no text to write, no microphone, its outline shown', () => {
    const dictation = { transcribe: async () => '' };
    const { input } = renderComposer({ layout: 'bar', dictation });
    expect(input).toHaveProperty('disabled', false);
    expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy();
    expect((input.closest('form') as HTMLFormElement).dataset.working).toBeUndefined();
    cleanup();

    render(
      <ChatComposer
        layout="bar"
        value=""
        onValueChange={() => {}}
        onSubmit={() => {}}
        onStop={() => {}}
        placeholder="Message"
        dictation={dictation}
        running
      />,
    );
    const working = screen.getByPlaceholderText('Working…');
    expect(working).toHaveProperty('disabled', true);
    expect(screen.queryByRole('button', { name: 'Dictate' })).toBeNull();
    expect((working.closest('form') as HTMLFormElement).dataset.working).toBe('true');
  });

  it("lets a conversation's page write and dictate while the answer is written", () => {
    const { input } = renderComposer({ running: true, dictation: { transcribe: async () => '' } });

    expect(input).toHaveProperty('disabled', false);
    expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy();
    expect((input.closest('form') as HTMLFormElement).dataset.working).toBeUndefined();
  });

  it('gives a bar its focus back once the answer is written', () => {
    const props = {
      layout: 'bar' as const,
      value: '',
      onValueChange: () => {},
      onSubmit: () => {},
      onStop: () => {},
      placeholder: 'Message',
    };
    const { rerender } = render(<ChatComposer {...props} running />);
    rerender(<ChatComposer {...props} running={false} />);

    expect(document.activeElement).toBe(screen.getByPlaceholderText('Message'));
  });

  it('hands pasted files over instead of pasting them as text', () => {
    const onPasteFiles = vi.fn();
    const { input } = renderComposer({ onPasteFiles });
    const file = new File(['png'], 'shot.png', { type: 'image/png' });

    fireEvent.paste(input, { clipboardData: { files: [file] } });
    expect(onPasteFiles).toHaveBeenCalledWith([file]);
  });
});

/** A microphone that hears "voice", and a recorder of it, as browsers give them. */
function stubMicrophone({ refused = false } = {}) {
  const track = { stop: vi.fn() };
  vi.stubGlobal('navigator', {
    mediaDevices: {
      getUserMedia: refused
        ? () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
        : () => Promise.resolve({ getTracks: () => [track] }),
    },
  });
  vi.stubGlobal(
    'MediaRecorder',
    class {
      mimeType = 'audio/webm';
      state = 'inactive';
      ondataavailable?: (event: { data: Blob }) => void;
      onstop?: () => void;
      start() {
        this.state = 'recording';
      }
      stop() {
        this.state = 'inactive';
        this.ondataavailable?.({ data: new Blob(['voice'], { type: 'audio/webm' }) });
        this.onstop?.();
      }
    },
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  return { track };
}

/** A composer as pages hold it: its text in their state, sent as it is. */
function Dictating(props: {
  transcribe: (audio: File) => Promise<string>;
  onSubmit: (text: string) => void;
  onError?: (error: unknown) => void;
}) {
  const [value, setValue] = useState('Hi there');
  return (
    <ChatComposer
      value={value}
      onValueChange={setValue}
      onSubmit={() => props.onSubmit(value)}
      dictation={{ transcribe: props.transcribe, onError: props.onError }}
      placeholder="Message"
    />
  );
}

describe('ChatComposer dictation', () => {
  it('writes what was said where the caret was, and sends it when asked', async () => {
    const { track } = stubMicrophone();
    const transcribe = vi.fn(async (_audio: File) => 'how are you?');
    const onSubmit = vi.fn();
    render(<Dictating transcribe={transcribe} onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    const send = await screen.findByRole('button', { name: 'Send what you said' });
    await waitFor(() => expect(send).toHaveProperty('disabled', false));
    expect(screen.getByRole('status', { name: 'Recording' })).toBeTruthy();
    await act(async () => fireEvent.click(send));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('Hi there how are you?'));
    const audio = transcribe.mock.calls[0]?.[0];
    expect(audio?.name).toBe('recording.webm');
    expect(track.stop).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy();
  });

  it('writes it without sending, or forgets it when cancelled', async () => {
    stubMicrophone();
    const onSubmit = vi.fn();
    render(<Dictating transcribe={async () => 'again'} onSubmit={onSubmit} />);
    const input = screen.getByPlaceholderText('Message') as HTMLTextAreaElement;

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    const stop = await screen.findByRole('button', { name: 'Stop dictation' });
    await waitFor(() => expect(stop).toHaveProperty('disabled', false));
    await act(async () => fireEvent.click(stop));
    await waitFor(() => expect(input.value).toBe('Hi there again'));

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel dictation' }));
    expect(input.value).toBe('Hi there again');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('says when the microphone is refused', async () => {
    stubMicrophone({ refused: true });
    const onError = vi.fn();
    render(<Dictating transcribe={async () => ''} onSubmit={vi.fn()} onError={onError} />);

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));

    await waitFor(() => expect(onError).toHaveBeenCalledOnce());
    expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy();
  });
});

describe('ChatComposer live dictation', () => {
  it('shows what is heard where it goes, the text kept, then writes it', async () => {
    stubMicrophone();
    let hear: (text: string) => void = () => {};
    const listen = vi.fn((_microphone: MediaStream, handlers: { onText: typeof hear }) => {
      hear = handlers.onText;
      return { finish: async () => 'how are you?', cancel: vi.fn() };
    });
    function Page() {
      const [value, setValue] = useState('Hi there');
      return (
        <ChatComposer
          value={value}
          onValueChange={setValue}
          onSubmit={() => {}}
          dictation={{ listen }}
          placeholder="Message"
        />
      );
    }
    render(<Page />);
    const input = screen.getByPlaceholderText('Message') as HTMLTextAreaElement;

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }));
    const stop = await screen.findByRole('button', { name: 'Stop dictation' });
    await waitFor(() => expect(stop).toHaveProperty('disabled', false));
    act(() => hear('how are'));

    expect(screen.getByText('how are').tagName).toBe('EM');
    expect(input.hidden).toBe(true);
    const row = input.closest('[data-slot="chat-composer-row"]');
    expect(row?.hasAttribute('data-full')).toBe(true);

    await act(async () => fireEvent.click(stop));
    await waitFor(() => expect(input.value).toBe('Hi there how are you?'));
    expect(input.hidden).toBe(false);
  });
});

describe('ChatComposer tools', () => {
  it('shows its tools beside the text of a bar, and hides them while the answer is written', () => {
    const tools = <button type="button">Attach</button>;
    const { rerender } = render(
      <ChatComposer
        layout="bar"
        value=""
        onValueChange={() => {}}
        onSubmit={() => {}}
        placeholder="Message"
        tools={tools}
      />,
    );
    expect(screen.getByRole('button', { name: 'Attach' })).toBeTruthy();

    rerender(
      <ChatComposer
        layout="bar"
        value=""
        onValueChange={() => {}}
        onSubmit={() => {}}
        onStop={() => {}}
        placeholder="Message"
        tools={tools}
        running
      />,
    );
    expect(screen.queryByRole('button', { name: 'Attach' })).toBeNull();
  });

  it('shows its tools in a conversation, on the row of the text', () => {
    renderComposer({ tools: <button type="button">Attach</button> });

    const attach = screen.getByRole('button', { name: 'Attach' });
    expect(attach.closest('[data-slot="chat-composer"]')).not.toBeNull();
    const row = attach.closest('[data-slot="chat-composer-row"]');
    expect(row?.contains(screen.getByRole('textbox'))).toBe(true);
    expect(row?.hasAttribute('data-full')).toBe(false);
  });
});
