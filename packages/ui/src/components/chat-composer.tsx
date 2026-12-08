import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowUpIcon, MicrophoneIcon, StopIcon, XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { useAudioRecorder } from '../lib/use-audio-recorder.ts';
import { Button } from './button.tsx';
import { RecordingWaveform } from './recording-waveform.tsx';
import { Spinner } from './spinner.tsx';

/** Dictation: what the person says, recorded, then written where the caret was. */
export interface ChatComposerDictation {
  /** Turns a recording into text (a speech-to-text service). */
  transcribe: (audio: File) => Promise<string>;
  /** The microphone was refused, or the recording could not be transcribed. */
  onError?: (error: unknown) => void;
}

/**
 * How the composer is laid out: `stacked`, the text above a row of tools and buttons (a
 * conversation's page); `bar`, one line, an icon before the text and the buttons after it (an
 * assistant floating over another page).
 */
export type ChatComposerLayout = 'stacked' | 'bar';

export interface ChatComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Sends the message: the button, or Enter (Shift+Enter starts a new line). */
  onSubmit: () => void;
  /**
   * An answer is being written: the send button becomes a stop button calling `onStop`. A bar
   * also waits for it: its text can't be written ("Working…"), its microphone hides, and a
   * rainbow outline goes round it in place of its border.
   */
  running?: boolean;
  onStop?: () => void;
  /** Whether the message may be sent (something written, attachments ready). */
  canSubmit?: boolean;
  /** Files pasted into the text (a screenshot), to attach. */
  onPasteFiles?: (files: File[]) => void;
  /** People may dictate their message: a microphone button, beside the send button. */
  dictation?: ChatComposerDictation;
  placeholder?: string;
  /** Above the text: the attachments, as `AttachmentChip`s. */
  attachments?: React.ReactNode;
  /** Bottom left, beside the send button: an attach button, choices for the answer. */
  tools?: React.ReactNode;
  layout?: ChatComposerLayout;
  /**
   * In a bar, before the text: whose composer it is (a `Mascot`, thinking while `running`), seen
   * only (`aria-hidden`) or a button. Without one, a spinner shows while `running`.
   */
  icon?: React.ReactNode;
  autoFocus?: boolean;
  /**
   * Each new value puts the focus in the text: what asks for it from elsewhere (the assistant's
   * dock opening) counts up. None, or 0, asks nothing.
   */
  focusRequest?: number;
  disabled?: boolean;
  className?: string;
}

/** `text` written into `value` at `caret`, a space either side where words would touch. */
function insertAt(value: string, caret: number, text: string): { value: string; caret: number } {
  const at = Math.min(Math.max(caret, 0), value.length);
  const before = value.slice(0, at);
  const after = value.slice(at);
  const head = `${before}${before && !/\s$/.test(before) ? ' ' : ''}${text}`;
  return { value: `${head}${after && !/^\s/.test(after) ? ' ' : ''}${after}`, caret: head.length };
}

/**
 * Where a message to an assistant is written: the text grows with what is typed, the
 * attachments sit above it, the tools and the send button under it. With `dictation`, the
 * person may speak instead: while they do, the bar under the text becomes a cancel button, their
 * voice's waveform, a button that writes what they said, and one that sends it at once.
 */
export function ChatComposer({
  value,
  onValueChange,
  onSubmit,
  running = false,
  onStop,
  canSubmit = value.trim() !== '',
  onPasteFiles,
  dictation,
  placeholder,
  attachments,
  tools,
  layout = 'stacked',
  icon,
  autoFocus = false,
  focusRequest,
  disabled = false,
  className,
}: ChatComposerProps) {
  const t = useSharedMessages().ui.chatComposer;
  const sendable = canSubmit && !running && !disabled;
  // A bar (an assistant over another page) waits for its answer; a conversation's page doesn't.
  const working = running && layout === 'bar';
  const formRef = React.useRef<HTMLFormElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  // The answer written, the text takes the focus back, unless it went elsewhere meanwhile.
  const wasWorking = React.useRef(working);
  React.useEffect(() => {
    if (wasWorking.current && !working && document.hasFocus()) {
      const active = document.activeElement;
      if (!active || active === document.body || formRef.current?.contains(active)) {
        inputRef.current?.focus();
      }
    }
    wasWorking.current = working;
  }, [working]);
  React.useEffect(() => {
    if (focusRequest) inputRef.current?.focus();
  }, [focusRequest]);
  const recorder = useAudioRecorder();
  const [transcribing, setTranscribing] = React.useState(false);
  // Where the caret last was in the text: the bar's buttons take the focus away.
  const caret = React.useRef<number | null>(null);
  // The text as it is now: the person may type while their dictation is transcribed.
  const latestValue = React.useRef(value);
  React.useEffect(() => {
    latestValue.current = value;
  }, [value]);
  // Which dictation is being transcribed: cancelling one forgets its text.
  const dictationRun = React.useRef(0);
  // The text dictated to send, once the page has it as the value.
  const sendWhen = React.useRef<string | null>(null);
  const dictating = recorder.state !== 'idle' || transcribing;

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (sendable && !dictating) onSubmit();
  };

  // A dictation sent: it goes once the page passed its text back (`onSubmit` sends the value).
  React.useEffect(() => {
    if (sendWhen.current === null || sendWhen.current !== value) return;
    sendWhen.current = null;
    if (sendable) onSubmit();
  }, [value, sendable, onSubmit]);

  const rememberCaret = (event: React.SyntheticEvent<HTMLTextAreaElement>) => {
    caret.current = event.currentTarget.selectionStart;
  };

  const startDictation = async () => {
    try {
      await recorder.start();
    } catch (error) {
      dictation?.onError?.(error);
    }
  };

  /** Ends the dictation: what was said is written where the caret was, then maybe sent. */
  const endDictation = async (send: boolean) => {
    if (!dictation || transcribing) return;
    const run = ++dictationRun.current;
    setTranscribing(true);
    try {
      const audio = await recorder.stop();
      const text = audio && audio.size > 0 ? (await dictation.transcribe(audio)).trim() : '';
      if (run !== dictationRun.current || !text) return;
      const current = latestValue.current;
      const inserted = insertAt(current, caret.current ?? current.length, text);
      caret.current = inserted.caret;
      if (send) sendWhen.current = inserted.value;
      onValueChange(inserted.value);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.setSelectionRange(inserted.caret, inserted.caret);
      });
    } catch (error) {
      if (run === dictationRun.current) dictation.onError?.(error);
    } finally {
      if (run === dictationRun.current) setTranscribing(false);
    }
  };

  const cancelDictation = () => {
    dictationRun.current++;
    recorder.cancel();
    setTranscribing(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // A composition (an accented letter, Japanese input) ends with Enter: it does not send.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  const onPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onPasteFiles) return;
    const files = [...event.clipboardData.files];
    if (files.length === 0) return;
    event.preventDefault();
    onPasteFiles(files);
  };

  const input = (
    <textarea
      ref={inputRef}
      data-slot="chat-composer-input"
      value={value}
      onChange={(event) => {
        onValueChange(event.target.value);
        caret.current = event.target.selectionStart;
      }}
      onSelect={rememberCaret}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      placeholder={working ? t.working : placeholder}
      // biome-ignore lint/a11y/noAutofocus: opening a conversation is opening its composer.
      autoFocus={autoFocus}
      disabled={disabled || working}
      rows={1}
      className={cn(
        'field-sizing-content w-full resize-none bg-transparent px-2 py-1.5 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm',
        layout === 'bar' ? 'max-h-40 min-h-8 min-w-0 flex-1 py-1' : 'max-h-60 min-h-10',
      )}
    />
  );

  const dictationControls = (
    <>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={t.cancelDictation}
        title={t.cancelDictation}
        onClick={cancelDictation}
      >
        <XIcon />
      </Button>
      <RecordingWaveform
        analyser={recorder.analyser}
        seconds={recorder.seconds}
        paused={transcribing}
        label={transcribing ? t.transcribing : t.recording}
      />
      <div className="flex items-center gap-1">
        <Button
          type="button"
          size="icon-sm"
          variant="secondary"
          aria-label={t.stopDictation}
          title={t.stopDictation}
          disabled={transcribing || recorder.state !== 'recording'}
          onClick={() => endDictation(false)}
        >
          <StopIcon weight="fill" />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          aria-label={t.sendDictation}
          title={t.sendDictation}
          loading={transcribing}
          disabled={running || recorder.state !== 'recording'}
          onClick={() => endDictation(true)}
        >
          <ArrowUpIcon />
        </Button>
      </div>
    </>
  );

  const buttons = (
    <div className="flex shrink-0 items-center gap-1">
      {dictation && !working && (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={t.dictate}
          title={t.dictate}
          disabled={disabled}
          onClick={startDictation}
        >
          <MicrophoneIcon />
        </Button>
      )}
      {running ? (
        <Button
          type="button"
          size="icon-sm"
          variant="secondary"
          aria-label={t.stop}
          title={t.stop}
          onClick={onStop}
          disabled={!onStop}
        >
          <StopIcon weight="fill" />
        </Button>
      ) : (
        <Button
          type="submit"
          size="icon-sm"
          aria-label={t.send}
          title={t.send}
          disabled={!sendable}
        >
          <ArrowUpIcon />
        </Button>
      )}
    </div>
  );

  return (
    <form
      ref={formRef}
      data-slot="chat-composer"
      data-layout={layout}
      data-working={working || undefined}
      aria-busy={running || undefined}
      onSubmit={submit}
      className={cn(
        'relative flex flex-col gap-2 rounded-xl border bg-card p-2.5 shadow-xs transition-[color,box-shadow,border-color]',
        // Working, the outline is its only edge: no border, no focus ring.
        working
          ? 'border-transparent'
          : 'focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
        layout === 'bar' && 'p-2 shadow-lg',
        // A bar floats over the page: it stays opaque, its controls saying it is disabled.
        disabled && layout !== 'bar' && 'opacity-50',
        className,
      )}
    >
      {/* The outline a bar shows while it works (drawn by the stylesheet). */}
      {layout === 'bar' && <span data-slot="chat-composer-outline" aria-hidden />}
      {attachments && <div className="flex flex-wrap gap-2">{attachments}</div>}
      {layout === 'bar' ? (
        dictating ? (
          <div className="flex items-center justify-between gap-2">{dictationControls}</div>
        ) : (
          // Its buttons stay on the last line as the text grows.
          <div className="flex items-end gap-2">
            {(icon || running) && (
              <span
                data-slot="chat-composer-icon"
                className="flex size-8 shrink-0 items-center justify-center text-primary [&_svg]:size-5"
              >
                {icon ?? <Spinner aria-hidden className="text-primary" />}
              </span>
            )}
            {input}
            {buttons}
          </div>
        )
      ) : (
        <>
          {input}
          {/*
            Its buttons sit in its corners, round: its corner (`rounded-xl`) is theirs (16px)
            plus its padding and border, so the curves run side by side.
          */}
          {dictating ? (
            <div className="flex items-center justify-between gap-2">{dictationControls}</div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1">{tools}</div>
              {buttons}
            </div>
          )}
        </>
      )}
    </form>
  );
}
