import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretLeftIcon, CaretRightIcon, ClockIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Button } from '../act/button.tsx';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';
import { Bubble } from './thread.tsx';

/** Written while she works: grey, and it says when she reads it. */
export function QueuedMessage({ when, children }: { when: string; children: React.ReactNode }) {
  return (
    <>
      <Bubble from="me" queued>
        {children}
      </Bubble>
      <p className="flex items-center justify-end gap-1 self-end text-grey text-small">
        <ClockIcon aria-hidden className="size-4" />
        {when}
      </p>
    </>
  );
}

/** Sometimes she answers only with a sign, on the bubble's corner. */
export function Reaction({ sign, label }: { sign: string; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      data-free-corners
      className="grid h-7 w-8 place-items-center rounded-full bg-white text-ink text-small shadow-rest"
    >
      {sign}
    </span>
  );
}

/** A message become a field again, in its place: sending redoes what follows. */
export function EditMessage({
  initial,
  onSend,
  onCancel,
}: {
  initial: string;
  onSend: (value: string) => void;
  onCancel: () => void;
}) {
  const t = useSharedMessages();
  const [value, setValue] = React.useState(initial);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) onSend(value);
      }}
      className="grid w-full max-w-130 gap-2 self-end phone:max-w-full"
    >
      <textarea
        aria-label={t.ui.editMessage.label}
        value={value}
        // biome-ignore lint/a11y/noAutofocus: asked for, to be written in.
        autoFocus
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel();
        }}
        className="field-border field-sizing-content min-h-20 w-full resize-none rounded-control border-edge bg-white px-4 py-2.5 outline-none focus:border-ink focus:shadow-halo"
      />
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>{t.common.cancel}</Button>
        <Button type="submit" variant="ink" disabled={!value.trim()}>
          {t.ui.editMessage.send}
        </Button>
      </div>
    </form>
  );
}

/** Editing or asking again opens another way on: the former stays, "1 of 2". */
export function BranchPager({
  index,
  count,
  onSelect,
  from = 'me',
  className,
}: {
  /** From 0. */
  index: number;
  count: number;
  onSelect: (index: number) => void;
  from?: 'me' | 'her';
  className?: string;
}) {
  const t = useSharedMessages();
  return (
    <div
      className={cn(
        'flex items-center gap-1 text-grey text-small tabular-nums',
        from === 'me' ? 'self-end' : 'self-start',
        className,
      )}
    >
      <IconButton
        icon={CaretLeftIcon}
        label={t.common.previous}
        weight="bold"
        size="small"
        disabled={index <= 0}
        onClick={() => onSelect(index - 1)}
      />
      <span>{t.ui.branchPager.position(index + 1, count)}</span>
      <IconButton
        icon={CaretRightIcon}
        label={t.common.next}
        weight="bold"
        size="small"
        disabled={index >= count - 1}
        onClick={() => onSelect(index + 1)}
      />
    </div>
  );
}
