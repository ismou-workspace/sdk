import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Button } from '../act/button.tsx';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';
import { Month } from './month.tsx';

export interface PeriodNavProps {
  /** The dates one looks at, in words: "24 to 30 August". */
  title: string;
  /** A day of the period, the month it opens on. */
  value: Date;
  onPick: (day: Date) => void;
  /** One step back or on: a day, a week or a month. A swipe steps too. */
  onStep: (step: -1 | 1) => void;
  today?: Date;
  /** Given when today isn't among the dates shown: a button goes back to it. */
  onToday?: () => void;
  className?: string;
}

/** How far a finger goes sideways before it steps. */
const SWIPE = 60;

/** Which dates one looks at. The title opens a date, the arrows go one step. */
export function PeriodNav({
  title,
  value,
  onPick,
  onStep,
  today,
  onToday,
  className,
}: PeriodNavProps) {
  const t = useSharedMessages().ui.periodNav;
  const [open, setOpen] = React.useState(false);
  const from = React.useRef<number>(undefined);
  const button = React.useRef<HTMLButtonElement>(null);
  return (
    <div className={cn('grid gap-2', className)}>
      <div
        className="flex min-h-11 touch-pan-y items-center justify-between gap-4"
        onPointerDown={(event) => {
          from.current = event.pointerType === 'touch' ? event.clientX : undefined;
        }}
        onPointerUp={(event) => {
          const moved = from.current === undefined ? 0 : event.clientX - from.current;
          if (Math.abs(moved) > SWIPE) onStep(moved > 0 ? -1 : 1);
          from.current = undefined;
        }}
      >
        <h2 className="-ml-2 min-w-0 text-subtitle">
          <button
            ref={button}
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-image px-2 hoverable:bg-mist"
          >
            <span className="truncate">{title}</span>
            <CaretDownIcon aria-hidden weight="bold" className="size-3.5 shrink-0" />
          </button>
        </h2>
        <div className="flex gap-1">
          {onToday && (
            <Button variant="white" onClick={onToday}>
              {t.today}
            </Button>
          )}
          <IconButton
            icon={CaretLeftIcon}
            weight="bold"
            label={t.previous}
            onClick={() => onStep(-1)}
          />
          <IconButton
            icon={CaretRightIcon}
            weight="bold"
            label={t.next}
            onClick={() => onStep(1)}
          />
        </div>
      </div>
      {open && (
        // biome-ignore lint/a11y/noStaticElementInteractions: Escape, from any day in it.
        <div
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            setOpen(false);
            button.current?.focus();
          }}
        >
          <Month
            value={value}
            today={today}
            autoFocus
            onSelect={(day) => {
              onPick(day);
              setOpen(false);
              button.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
}
