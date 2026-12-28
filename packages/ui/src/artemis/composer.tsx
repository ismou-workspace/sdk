import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowUpIcon, MicrophoneIcon, PlusIcon, StopIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';

export interface ComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  onSend: () => void;
  /** She is working: the arrow becomes a stop. */
  onStop?: (() => void) | undefined;
  /** Opens the choice of what to join. */
  onAttach?: () => void;
  /** Files pasted or dropped on the field. */
  onFiles?: (files: File[]) => void;
  onDictate?: () => void;
  /** What is joined, drawn above (`Uploads`). */
  attachments?: React.ReactNode;
  /** Something is joined and has arrived: there is something to send without a word. */
  attached?: boolean;
  /** Something joined is still arriving: the arrow waits. */
  pending?: boolean;
  /** At the left: the launcher. */
  app?: React.ReactNode;
  placeholder?: string;
  className?: string;
}

/** Past one line, the text takes the whole width and the buttons pass under it. */
const ONE_LINE = 44;

const touch = () => window.matchMedia?.('(pointer: coarse)').matches === true;

/**
 * The bar, at her place: here one writes and `Enter` sends (on a phone it breaks, the arrow
 * sends). 56 at rest, 188 of text at most, then it scrolls.
 */
export function Composer({
  value,
  onValueChange,
  onSend,
  onStop,
  onAttach,
  onFiles,
  onDictate,
  attachments,
  attached = false,
  pending = false,
  app,
  placeholder,
  className,
}: ComposerProps) {
  const t = useSharedMessages().ui.composer;
  const field = React.useRef<HTMLTextAreaElement>(null);
  const [tall, setTall] = React.useState(false);
  const ready = !pending && (value.trim() !== '' || attached);

  React.useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    if (value === '') return setTall(false);
    // Once tall it stays so until emptied: the width it gains would send it back and forth.
    if (element.scrollHeight > ONE_LINE) setTall(true);
  }, [value]);

  const send = () => {
    if (ready && !onStop) onSend();
  };
  return (
    <form
      data-surface
      aria-label={t.label}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className={cn(
        'bar-ring grid w-full grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] items-end rounded-box bg-white p-1.5 shadow-float',
        className,
      )}
    >
      {attachments && <div className="col-span-full min-w-0 pb-1.5">{attachments}</div>}
      <span className={cn('col-start-1', tall && 'row-start-3')}>{app}</span>
      {onAttach && (
        <IconButton
          icon={PlusIcon}
          label={t.attach}
          weight="bold"
          onClick={onAttach}
          className={cn('col-start-2', tall && 'row-start-3')}
        />
      )}
      <textarea
        ref={field}
        aria-label={placeholder ?? t.label}
        placeholder={placeholder ?? t.label}
        rows={1}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          if (touch()) return;
          event.preventDefault();
          send();
        }}
        onPaste={(event) => {
          const files = [...event.clipboardData.files];
          if (!onFiles || files.length === 0) return;
          event.preventDefault();
          onFiles(files);
        }}
        className={cn(
          'field-sizing-content max-h-47 min-h-11 w-full min-w-0 resize-none bg-transparent px-2 py-2.5 outline-none [scrollbar-width:thin] placeholder:truncate placeholder:text-placeholder',
          tall ? 'col-span-full row-start-2 px-3.5' : 'col-start-3',
        )}
      />
      {onDictate && !onStop && (
        <IconButton
          icon={MicrophoneIcon}
          label={t.dictate}
          onClick={onDictate}
          className={cn('col-start-4', tall && 'row-start-3')}
        />
      )}
      {onStop ? (
        <IconButton
          icon={StopIcon}
          label={t.stop}
          weight="fill"
          variant="ink"
          onClick={onStop}
          className={cn('col-start-5', tall && 'row-start-3')}
        />
      ) : (
        <IconButton
          icon={ArrowUpIcon}
          label={t.send}
          weight="bold"
          variant="ink"
          type="submit"
          disabled={!ready}
          className={cn('col-start-5', tall && 'row-start-3')}
        />
      )}
    </form>
  );
}
