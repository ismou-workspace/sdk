import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowUpIcon, MicrophoneIcon, StopIcon, XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { useTypeToFocus } from '../lib/type-to-focus.ts';
import { useAudioRecorder } from '../lib/use-audio-recorder.ts';
import { Button } from './button.tsx';
import { RecordingWaveform } from './recording-waveform.tsx';
import { Spinner } from './spinner.tsx';

/**
 * Dictation: what the person says, written where the caret was (at the end when the text had no
 * focus). Either as they speak (`listen`), or once they are done (`transcribe`).
 */
export type ChatComposerDictation = {
  /** The microphone was refused, or what was said could not be written. */
  onError?: (error: unknown) => void;
} & (
  | {
      /** Turns a recording into text (a speech-to-text service). */
      transcribe: (audio: File) => Promise<string>;
      listen?: never;
    }
  | {
      /** Writes what the microphone hears as it is said (a realtime speech-to-text service). */
      listen: (
        microphone: MediaStream,
        handlers: ChatComposerListeningHandlers,
      ) => ChatComposerListening;
      transcribe?: never;
    }
);

export interface ChatComposerListeningHandlers {
  /** Everything heard so far, the whole of it each time. */
  onText: (text: string) => void;
  /** Listening failed: what was written so far is kept. */
  onError: (error: unknown) => void;
}

/** A dictation written as it is spoken, under way. */
export interface ChatComposerListening {
  /** No more audio: the whole text, once the last words are written. */
  finish: () => Promise<string>;
  /** Stops listening, its text forgotten. */
  cancel: () => void;
}

/**
 * How the composer is laid out. Both are one line (tools, text, buttons) until the text no longer
 * fits on it: the text then takes the whole width, above the tools and buttons. `stacked` is a
 * conversation's page's; `bar` an assistant floating over another page, an icon before the tools.
 */
export type ChatComposerLayout = 'stacked' | 'bar';

export interface ChatComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  /**
   * Sends the message: the send button, or Enter (Shift+Enter starts a new line). While an answer
   * is written, it sends too: the page decides what that is (a steer, taken into the answer).
   */
  onSubmit: () => void;
  /**
   * An answer is being written. With no text, the button is a stop button calling `onStop`; with
   * text, it is the send button, calling `onSubmit` as usual. A bar also waits for it: its text
   * can't be written ("Working…"), its microphone hides, and a rainbow outline goes round it in
   * place of its border.
   */
  running?: boolean;
  onStop?: () => void;
  /**
   * Whether the message may be sent (something written, attachments ready). It does not depend on
   * `running`: while an answer is written, the send side is enabled as soon as there is text.
   */
  canSubmit?: boolean;
  /** Files pasted into the text (a screenshot), to attach. */
  onPasteFiles?: (files: File[]) => void;
  /** People may dictate their message: a microphone button, beside the send button. */
  dictation?: ChatComposerDictation;
  placeholder?: string;
  /** Above the text: the attachments, as `AttachmentChip`s. */
  attachments?: React.ReactNode;
  /**
   * Before the text: an attach button, and in a conversation, choices for the answer.
   * Hidden while an answer is written (a bar) or dictated.
   */
  tools?: React.ReactNode;
  /** The send button's icon. */
  sendIcon?: React.ReactNode;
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

/** `text` as it will sit in `value` at `at`: what comes before, it (spaced), what comes after. */
function around(value: string, at: number, text: string) {
  const index = Math.min(Math.max(at, 0), value.length);
  const before = value.slice(0, index);
  const after = value.slice(index);
  return {
    before,
    lead: before && !/\s$/.test(before) ? ' ' : '',
    text,
    trail: after && !/^\s/.test(after) ? ' ' : '',
    after,
  };
}

/** `text` written into `value` at `at`, a space either side where words would touch. */
function insertAt(value: string, at: number, text: string): { value: string; caret: number } {
  const parts = around(value, at, text);
  const head = `${parts.before}${parts.lead}${text}`;
  return { value: `${head}${parts.trail}${parts.after}`, caret: head.length };
}

/** A text longer than this never fits on the line: it isn't measured. */
const MAX_LINE_LENGTH = 400;

/** How long the text takes to move between the line and the whole width. */
const MOVE_MS = 180;

/**
 * Whether the text takes the whole width: it does not fit between the tools and the buttons. The
 * line's room is what they leave, whichever layout is shown, so the answer doesn't flicker.
 */
function useWrapped(
  value: string,
  refs: {
    row: React.RefObject<HTMLDivElement | null>;
    leading: React.RefObject<HTMLDivElement | null>;
    trailing: React.RefObject<HTMLDivElement | null>;
    mirror: React.RefObject<HTMLSpanElement | null>;
  },
): boolean {
  const [wrapped, setWrapped] = React.useState(false);
  const [rowWidth, setRowWidth] = React.useState(0);
  const { row, leading, trailing, mirror } = refs;
  React.useEffect(() => {
    if (!row.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setRowWidth(entry.contentRect.width);
    });
    observer.observe(row.current);
    return () => observer.disconnect();
  }, [row]);
  React.useLayoutEffect(() => {
    if (value.includes('\n') || value.length > MAX_LINE_LENGTH) {
      setWrapped(true);
      return;
    }
    const element = row.current;
    if (!element || !mirror.current) return;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
    const sides = [leading.current, trailing.current].reduce(
      (total, side) => total + (side?.offsetWidth ? side.offsetWidth + gap : 0),
      0,
    );
    const room = (rowWidth || element.clientWidth) - sides;
    setWrapped(value !== '' && room > 0 && mirror.current.offsetWidth > room);
  });
  return wrapped;
}

/** Moves the text smoothly when it changes place: from where it was to where it is. */
function useMove(
  full: boolean,
  form: React.RefObject<HTMLFormElement | null>,
  text: React.RefObject<HTMLDivElement | null>,
) {
  const last = React.useRef<{ full: boolean; height: number; left: number; top: number }>(null);
  React.useLayoutEffect(() => {
    const formElement = form.current;
    const textElement = text.current;
    if (!formElement || !textElement) return;
    const from = last.current;
    const to = {
      full,
      height: formElement.offsetHeight,
      left: textElement.offsetLeft,
      top: textElement.offsetTop,
    };
    last.current = to;
    if (!from || from.full === full || typeof formElement.animate !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timing = { duration: MOVE_MS, easing: 'ease-out' };
    formElement.animate([{ height: `${from.height}px` }, { height: `${to.height}px` }], timing);
    textElement.animate(
      [
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` },
        { transform: 'none' },
      ],
      timing,
    );
  });
}

/**
 * Where a message to an assistant is written: one line between the tools and the buttons, which
 * takes the whole width above them once the text outgrows it; the attachments sit above. With
 * `dictation`, the person may speak instead: the text takes the whole width, what they say shown
 * where it goes, and the row under it becomes a cancel button, their voice's waveform, a button
 * that writes what they said, and one that sends it at once.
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
  sendIcon = <ArrowUpIcon />,
  layout = 'stacked',
  icon,
  autoFocus = false,
  focusRequest,
  disabled = false,
  className,
}: ChatComposerProps) {
  const t = useSharedMessages().ui.chatComposer;
  const sendable = canSubmit && !disabled;
  // Without text, the button stops the answer being written; with text, it sends.
  const stopping = running && value.trim() === '';
  // A bar (an assistant over another page) waits for its answer; a conversation's page doesn't.
  const working = running && layout === 'bar';
  const formRef = React.useRef<HTMLFormElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  // Typing anywhere, with no field taking the keys, types into this text.
  useTypeToFocus(inputRef);
  // The answer written, the text takes the focus back, unless it went elsewhere meanwhile.
  const wasWorking = React.useRef(working);
  React.useEffect(() => {
    if (wasWorking.current && !working && document.hasFocus()) {
      const active = document.activeElement;
      if (!active || active === document.body || formRef.current?.contains(active)) {
        // Without scrolling: the thread stays where the person reads it.
        inputRef.current?.focus({ preventScroll: true });
      }
    }
    wasWorking.current = working;
  }, [working]);
  React.useEffect(() => {
    if (focusRequest) inputRef.current?.focus({ preventScroll: true });
  }, [focusRequest]);
  const recorder = useAudioRecorder();
  const [transcribing, setTranscribing] = React.useState(false);
  // The dictation under way: where its text goes, and what was heard of it so far.
  const [heard, setHeard] = React.useState<{ at: number; text: string } | null>(null);
  const insertion = React.useRef({ at: 0, text: '' });
  const listening = React.useRef<ChatComposerListening | null>(null);
  // The text as it is now, for when a dictation writes into it.
  const latestValue = React.useRef(value);
  React.useEffect(() => {
    latestValue.current = value;
  }, [value]);
  // Which dictation is being transcribed: cancelling one forgets its text.
  const dictationRun = React.useRef(0);
  // The text dictated to send, once the page has it as the value.
  const sendWhen = React.useRef<string | null>(null);
  const dictating = recorder.state !== 'idle' || transcribing;
  // Where the caret goes once a dictation has written its text (the input is shown again then).
  const writtenCaret = React.useRef<number | null>(null);
  React.useEffect(() => {
    const caretAt = writtenCaret.current;
    if (caretAt === null || dictating) return;
    writtenCaret.current = null;
    const input = inputRef.current;
    if (!input) return;
    input.focus({ preventScroll: true });
    input.setSelectionRange(caretAt, caretAt);
  }, [dictating]);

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

  /** Writes a dictation's text where it goes, then maybe sends the message. */
  const write = (text: string, send: boolean) => {
    if (!text) return;
    const inserted = insertAt(latestValue.current, insertion.current.at, text);
    if (send) sendWhen.current = inserted.value;
    writtenCaret.current = inserted.caret;
    onValueChange(inserted.value);
  };

  /** Forgets the dictation under way, the microphone released. */
  const closeDictation = () => {
    dictationRun.current++;
    listening.current?.cancel();
    listening.current = null;
    recorder.cancel();
    setTranscribing(false);
    setHeard(null);
  };

  const startDictation = async () => {
    if (!dictation) return;
    const input = inputRef.current;
    const at =
      input && document.activeElement === input
        ? (input.selectionEnd ?? value.length)
        : value.length;
    insertion.current = { at, text: '' };
    const run = ++dictationRun.current;
    setHeard({ at, text: '' });
    try {
      const microphone = await recorder.start();
      if (run !== dictationRun.current || !microphone || !dictation.listen) return;
      listening.current = dictation.listen(microphone, {
        onText: (text) => {
          if (run !== dictationRun.current) return;
          insertion.current.text = text;
          setHeard({ at, text });
        },
        onError: (error) => {
          if (run !== dictationRun.current) return;
          // What was heard stays.
          write(insertion.current.text.trim(), false);
          closeDictation();
          dictation.onError?.(error);
        },
      });
    } catch (error) {
      if (run !== dictationRun.current) return;
      setHeard(null);
      dictation.onError?.(error);
    }
  };

  /** Ends the dictation: what was said is written, then maybe sent. */
  const endDictation = async (send: boolean) => {
    if (!dictation || transcribing) return;
    const run = dictationRun.current;
    setTranscribing(true);
    try {
      const audio = await recorder.stop();
      let text = '';
      if (listening.current) text = await listening.current.finish();
      else if (dictation.transcribe && audio && audio.size > 0) {
        text = await dictation.transcribe(audio);
      }
      if (run !== dictationRun.current) return;
      write(text.trim(), send);
    } catch (error) {
      if (run !== dictationRun.current) return;
      write(insertion.current.text.trim(), false);
      dictation.onError?.(error);
    } finally {
      if (run === dictationRun.current) {
        listening.current?.cancel();
        listening.current = null;
        setTranscribing(false);
        setHeard(null);
      }
    }
  };

  // Leaving the page stops listening.
  React.useEffect(() => () => listening.current?.cancel(), []);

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

  // What the line's text takes of the width, and where the dictated words show.
  const rowRef = React.useRef<HTMLDivElement>(null);
  const leadingRef = React.useRef<HTMLDivElement>(null);
  const trailingRef = React.useRef<HTMLDivElement>(null);
  const textRef = React.useRef<HTMLDivElement>(null);
  const mirrorRef = React.useRef<HTMLSpanElement>(null);
  const previewRef = React.useRef<HTMLDivElement>(null);
  const markRef = React.useRef<HTMLSpanElement>(null);
  const wrapped = useWrapped(value, {
    row: rowRef,
    leading: leadingRef,
    trailing: trailingRef,
    mirror: mirrorRef,
  });
  const full = dictating || wrapped;
  useMove(full, formRef, textRef);

  const preview = dictating && heard ? around(value, heard.at, heard.text) : null;
  // The words being heard stay in view.
  React.useLayoutEffect(() => {
    const view = previewRef.current;
    const mark = markRef.current;
    if (!view || !mark) return;
    const bottom = mark.offsetTop + mark.offsetHeight;
    if (bottom > view.scrollTop + view.clientHeight) view.scrollTop = bottom - view.clientHeight;
  });

  // A line is 32px (a 24px line and 4px either side): the height of the round buttons, so on one
  // line the text and the buttons share their centre. The line stays 24px on every screen.
  const textClass = cn(
    'min-h-8 w-full px-3 py-1 text-base leading-6',
    layout === 'bar' ? 'max-h-40 md:text-sm md:leading-6' : 'max-h-60',
  );

  const input = (
    <textarea
      ref={inputRef}
      data-slot="chat-composer-input"
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      placeholder={working ? t.working : placeholder}
      // biome-ignore lint/a11y/noAutofocus: opening a conversation is opening its composer.
      autoFocus={autoFocus}
      disabled={disabled || working}
      // The dictation shows the text instead, while this input stays (its caret too).
      hidden={dictating}
      rows={1}
      className={cn(
        textClass,
        'field-sizing-content block resize-none bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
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
        onClick={closeDictation}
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
          disabled={recorder.state !== 'recording'}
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
          // The text keeps its focus: what is said goes at its caret.
          onMouseDown={(event) => event.preventDefault()}
          onClick={startDictation}
        >
          <MicrophoneIcon />
        </Button>
      )}
      {stopping ? (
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
          // Pressed, it squashes a little, and springs back.
          className="rounded-full transition-transform active:scale-95"
        >
          {sendIcon}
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
        'relative flex flex-col gap-2 border bg-card p-2 shadow-xs transition-[color,box-shadow,border-color]',
        // Round controls in a field: its corners are their radius plus the padding, on every line.
        'rounded-composer',
        // Working, the outline is its only edge: no border, no focus ring.
        working
          ? 'border-transparent'
          : 'focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
        layout === 'bar' && 'shadow-lg',
        // A bar floats over the page: it stays opaque, its controls saying it is disabled.
        disabled && layout !== 'bar' && 'opacity-50',
        className,
      )}
    >
      {/* The outline a bar shows while it works (drawn by the stylesheet). */}
      {layout === 'bar' && <span data-slot="chat-composer-outline" aria-hidden />}
      {attachments && <div className="flex flex-wrap gap-2">{attachments}</div>}
      {/* The text's width on one line, measured. */}
      <div aria-hidden className="invisible absolute h-0 w-0 overflow-hidden">
        <span
          ref={mirrorRef}
          className={cn(
            'absolute w-max whitespace-pre px-3 text-base',
            layout === 'bar' && 'md:text-sm',
          )}
        >
          {value.length > MAX_LINE_LENGTH ? '' : value}
        </span>
      </div>
      {/* One row, as a messenger's: the tools, the text, the round buttons. Outgrown, the text
          takes the row above them: the same elements, placed otherwise, so it keeps its caret. */}
      <div
        ref={rowRef}
        data-slot="chat-composer-row"
        data-full={full || undefined}
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-end gap-x-1 gap-y-2"
      >
        {!dictating && (
          <div
            ref={leadingRef}
            className={cn('col-start-1 flex shrink-0 items-center gap-1', full && 'row-start-2')}
          >
            {layout === 'bar' && (icon || running) && (
              <span
                data-slot="chat-composer-icon"
                className="flex size-8 shrink-0 items-center justify-center text-primary [&_svg]:size-5"
              >
                {icon ?? <Spinner aria-hidden className="text-primary" />}
              </span>
            )}
            {tools && !working && <div className="flex shrink-0 items-center gap-1">{tools}</div>}
          </div>
        )}
        <div
          ref={textRef}
          className={cn('min-w-0', full ? 'col-span-full row-start-1' : 'col-start-2 row-start-1')}
        >
          {input}
          {preview && (
            <div
              ref={previewRef}
              data-slot="chat-composer-dictation"
              aria-live="polite"
              className={cn(textClass, 'relative overflow-y-auto whitespace-pre-wrap break-words')}
            >
              {preview.before}
              {preview.lead}
              <span ref={markRef}>
                {preview.text ? (
                  <em className="text-muted-foreground">{preview.text}</em>
                ) : (
                  <MicrophoneIcon
                    aria-hidden
                    className="inline-block size-4 animate-pulse align-text-bottom text-muted-foreground motion-reduce:animate-none"
                  />
                )}
              </span>
              {preview.trail}
              {preview.after}
            </div>
          )}
        </div>
        {dictating ? (
          <div className="col-span-full flex min-w-0 items-center justify-between gap-2">
            {dictationControls}
          </div>
        ) : (
          <div
            ref={trailingRef}
            className={cn('col-start-3', full ? 'row-start-2' : 'row-start-1')}
          >
            {buttons}
          </div>
        )}
      </div>
    </form>
  );
}
