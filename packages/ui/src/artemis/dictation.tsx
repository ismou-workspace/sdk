import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowUpIcon, StopIcon, XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';
import { playTime } from '../views/player.tsx';

export interface DictationProps {
  /** How long it has been listening. */
  seconds: number;
  /** The words are being written: nothing is heard any more. */
  writing?: boolean;
  onCancel: () => void;
  /** Keeps the words in the composer, to read before sending. */
  onKeep: () => void;
  onSend: () => void;
  app?: React.ReactNode;
  className?: string;
}

/** The screen doesn't go out while one speaks. */
function useAwake() {
  React.useEffect(() => {
    const lock = navigator.wakeLock?.request('screen').catch(() => undefined);
    return () => void lock?.then((held) => held?.release());
  }, []);
}

/** Each bar keeps its own time, so that the row never moves as one. */
function beat(index: number): React.CSSProperties {
  if (index % 5 === 1) return { animationDuration: '1.1s', animationDelay: '-0.7s' };
  if (index % 4 === 0) return { animationDuration: '0.75s', animationDelay: '-0.4s' };
  return index % 3 === 2 ? { animationDuration: '0.6s' } : {};
}

/** The voice in place of the text: the cross cancels, the square keeps, the arrow sends. */
export function Dictation({
  seconds,
  writing = false,
  onCancel,
  onKeep,
  onSend,
  app,
  className,
}: DictationProps) {
  const t = useSharedMessages().ui.dictation;
  useAwake();
  return (
    <div
      data-surface
      className={cn(
        'flex h-14 w-full items-center rounded-box bg-white p-1.5 shadow-float',
        className,
      )}
    >
      {app && <span className="phone:hidden">{app}</span>}
      <IconButton icon={XIcon} label={t.cancel} weight="bold" onClick={onCancel} />
      <div className="flex min-w-0 flex-1 items-center justify-center gap-3 overflow-hidden">
        <span aria-hidden className="flex h-7 items-center gap-[3px]">
          {Array.from({ length: 24 }, (_, index) => (
            <span
              key={index}
              className={cn(
                'w-1 rounded-full bg-pink',
                index >= 14 && 'phone:hidden',
                writing ? 'h-1 opacity-50' : 'h-2 animate-voice',
              )}
              style={writing ? undefined : beat(index)}
            />
          ))}
        </span>
        <span role="status" className="truncate text-grey text-small tabular-nums">
          {writing ? t.writing : playTime(seconds)}
        </span>
      </div>
      <IconButton
        icon={StopIcon}
        label={t.keep}
        weight="fill"
        onClick={onKeep}
        disabled={writing}
      />
      <IconButton
        icon={ArrowUpIcon}
        label={t.send}
        weight="bold"
        variant="ink"
        onClick={onSend}
        disabled={writing}
      />
    </div>
  );
}
