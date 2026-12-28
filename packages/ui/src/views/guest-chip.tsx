import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CheckIcon, ClockIcon, QuestionIcon, XIcon } from '@phosphor-icons/react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';
import { Avatar } from '../show/avatar.tsx';
import type { GuestAnswer } from './day-events.ts';

const MARKS = {
  accepted: { drawing: CheckIcon, tone: 'bg-mint-soft text-mint-ink' },
  tentative: { drawing: QuestionIcon, tone: 'bg-butter-soft text-ink' },
  declined: { drawing: XIcon, tone: 'bg-coral-soft text-coral-ink' },
  'needs-action': { drawing: ClockIcon, tone: 'bg-white text-ink' },
};

/** A guest's answer: a check, a question, a cross, or a clock while there is none. */
export function AnswerMark({ answer, className }: { answer: GuestAnswer; className?: string }) {
  const t = useSharedMessages().ui.guest;
  const { drawing: Drawing, tone } = MARKS[answer];
  return (
    <span
      role="img"
      aria-label={t[answer]}
      className={cn('grid size-5 shrink-0 place-items-center rounded-full', tone, className)}
    >
      <Drawing aria-hidden weight="bold" className="size-3" />
    </span>
  );
}

export interface GuestChipProps {
  name: string;
  photo?: string;
  /** Left out, or `null`: they weren't asked. */
  answer?: GuestAnswer | null;
  /** Opens who they are. */
  onOpen?: () => void;
  /** A cross takes them off the list. */
  onRemove?: () => void;
  className?: string;
}

/** A guest of an event, in a pill: face, name, answer. */
export function GuestChip({ name, photo, answer, onOpen, onRemove, className }: GuestChipProps) {
  const t = useSharedMessages().ui.guest;
  return (
    <span
      className={cn(
        'inline-flex h-8 min-w-0 max-w-full items-center gap-1.5 rounded-full bg-mist pl-1 text-small',
        onRemove ? 'pr-0' : answer ? 'pr-1.5' : 'pr-3',
        className,
      )}
    >
      <Avatar name={name} size={24} {...(photo !== undefined && { photo })} />
      {onOpen ? (
        <button type="button" onClick={onOpen} className="hit h-8 min-w-11 truncate text-left">
          {name}
        </button>
      ) : (
        <span className="truncate">{name}</span>
      )}
      {answer && <AnswerMark answer={answer} />}
      {onRemove && (
        <IconButton icon={XIcon} size="small" label={t.remove(name)} onClick={onRemove} />
      )}
    </span>
  );
}
