import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowUpIcon, StopIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';

export interface ChatComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Sends the message: the button, or Enter (Shift+Enter starts a new line). */
  onSubmit: () => void;
  /** An answer is being written: the send button becomes a stop button calling `onStop`. */
  running?: boolean;
  onStop?: () => void;
  /** Whether the message may be sent (something written, attachments ready). */
  canSubmit?: boolean;
  /** Files pasted into the text (a screenshot), to attach. */
  onPasteFiles?: (files: File[]) => void;
  placeholder?: string;
  /** Above the text: the attachments, as `AttachmentChip`s. */
  attachments?: React.ReactNode;
  /** Bottom left, beside the send button: an attach button, choices for the answer. */
  tools?: React.ReactNode;
  autoFocus?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Where a message to an assistant is written: the text grows with what is typed, the
 * attachments sit above it, the tools and the send button under it.
 */
export function ChatComposer({
  value,
  onValueChange,
  onSubmit,
  running = false,
  onStop,
  canSubmit = value.trim() !== '',
  onPasteFiles,
  placeholder,
  attachments,
  tools,
  autoFocus = false,
  disabled = false,
  className,
}: ChatComposerProps) {
  const t = useSharedMessages().ui.chatComposer;
  const sendable = canSubmit && !running && !disabled;

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (sendable) onSubmit();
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

  return (
    <form
      data-slot="chat-composer"
      onSubmit={submit}
      className={cn(
        'flex flex-col gap-2 rounded-2xl border bg-card p-2 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
        disabled && 'opacity-50',
        className,
      )}
    >
      {attachments && <div className="flex flex-wrap gap-2">{attachments}</div>}
      <textarea
        data-slot="chat-composer-input"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        placeholder={placeholder}
        // biome-ignore lint/a11y/noAutofocus: opening a conversation is opening its composer.
        autoFocus={autoFocus}
        disabled={disabled}
        rows={1}
        className="field-sizing-content max-h-60 min-h-10 w-full resize-none bg-transparent px-2 py-1.5 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm"
      />
      {/* Its buttons sit in its corners: concentric with them (rounded-2xl less p-2). */}
      <div className="flex items-center justify-between gap-2 [&_[data-slot=button]]:rounded-lg">
        <div className="flex min-w-0 items-center gap-1">{tools}</div>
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
    </form>
  );
}
