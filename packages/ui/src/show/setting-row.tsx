import { CaretRightIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Media, type MediaProps } from './media.tsx';
import { Surface } from './surface.tsx';

export interface SettingRowProps {
  /** On every row of a group, or on none. */
  media?: MediaProps;
  title: React.ReactNode;
  detail?: React.ReactNode;
  /** A state (`Badge`) or the control that sets it: `Select`, `Segments`, a small `Button`. */
  end?: React.ReactNode;
  /** It opens a page: a chevron says so. */
  onOpen?: () => void;
  href?: string;
  /** The row acts: no chevron. */
  onAct?: () => void;
  /** The serious one, the last of its group: in red. */
  danger?: boolean;
  disabled?: boolean;
  className?: string;
}

/** One setting on one line: it sets, writes, opens a page or acts, and the whole line answers. */
export function SettingRow({
  media,
  title,
  detail,
  end,
  onOpen,
  href,
  onAct,
  danger = false,
  disabled = false,
  className,
}: SettingRowProps) {
  const opens = onOpen !== undefined || href !== undefined;
  const shared = cn(
    'flex min-h-14 w-full items-center gap-3 rounded-inner py-2 pr-5 text-left',
    media ? 'min-h-15 pl-2' : 'pl-5',
    (opens || onAct) &&
      'transition-[background-color] duration-quick hoverable:bg-veil disabled:opacity-[0.38]',
    className,
  );
  const body = (
    <>
      {media && <Media {...media} size={44} />}
      <span className="min-w-0 flex-1">
        <b className={cn('block font-medium', danger && 'text-coral-ink')}>{title}</b>
        {detail && (
          <small className="wrap-anywhere block text-grey text-small on-light:text-ink">
            {detail}
          </small>
        )}
      </span>
      {end && <span className="flex shrink-0 items-center gap-2">{end}</span>}
      {opens && <CaretRightIcon aria-hidden className="size-4 shrink-0" />}
    </>
  );
  if (href !== undefined) {
    return (
      <a href={href} onClick={onOpen} className={shared}>
        {body}
      </a>
    );
  }
  const act = onOpen ?? onAct;
  if (act) {
    return (
      <button type="button" disabled={disabled} onClick={act} className={shared}>
        {body}
      </button>
    );
  }
  return <div className={shared}>{body}</div>;
}

export interface SettingGroupProps {
  label?: string;
  /** `SettingRow`s, or a control that is a row of its own (`Switch`). */
  children: React.ReactNode;
  className?: string;
}

/** A card of settings, a rule between two rows: label left, value right, nothing to save. */
export function SettingGroup({ label, children, className }: SettingGroupProps) {
  const id = React.useId();
  return (
    <section aria-labelledby={label ? id : undefined} className={cn('grid gap-2', className)}>
      {label && (
        <h3 id={id} className="px-7 font-medium">
          {label}
        </h3>
      )}
      <Surface padding="rows">
        <ul className="grid grid-cols-1">
          {React.Children.toArray(children).map((child) => (
            <li
              key={(child as React.ReactElement).key}
              className="min-w-0 border-line not-first:border-t"
            >
              {child}
            </li>
          ))}
        </ul>
      </Surface>
    </section>
  );
}
