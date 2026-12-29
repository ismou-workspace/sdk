import { capitalize } from '@ismou-workspace/translations';
import { useFormatLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import { CalendarBlankIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { describedBy, fieldBox, Labelled, type LabelledProps } from './labelled.tsx';
import { Month } from './month.tsx';

export interface DatePickerProps extends LabelledProps {
  value: Date | undefined;
  onChange: (day: Date) => void;
  /** The day marked as today. */
  today?: Date;
  /** Open from the start. */
  defaultOpen?: boolean;
  disabled?: boolean;
  id?: string;
}

/** A field that says the day in words; the month opens below it, in the form. */
export function DatePicker({
  label,
  help,
  error,
  className,
  value,
  onChange,
  today,
  defaultOpen = false,
  disabled,
  id,
}: DatePickerProps) {
  const t = useSharedMessages().ui.datePicker;
  const locale = useFormatLocale();
  const own = React.useId();
  const buttonId = id ?? own;
  const [open, setOpen] = React.useState(defaultOpen);
  const [asked, setAsked] = React.useState(false);
  const button = React.useRef<HTMLButtonElement>(null);
  const words = value
    ? capitalize(
        new Intl.DateTimeFormat(locale, {
          weekday: 'short',
          day: 'numeric',
          month: 'long',
          // The year says itself when it is another.
          ...(value.getFullYear() !== (today ?? new Date()).getFullYear() && { year: 'numeric' }),
        }).format(value),
        locale,
      )
    : t.none;
  return (
    <Labelled id={buttonId} label={label} help={help} error={error} className={className}>
      <button
        ref={button}
        type="button"
        id={buttonId}
        disabled={disabled}
        aria-expanded={open}
        aria-labelledby={`${buttonId}-label ${buttonId}-value`}
        aria-describedby={describedBy(buttonId, { help, error })}
        onClick={() => {
          setAsked(true);
          setOpen(!open);
        }}
        className={cn(
          fieldBox,
          'flex h-11 w-full items-center justify-between gap-2 rounded-control px-[18px] text-left',
        )}
      >
        <span id={`${buttonId}-value`} className={cn('min-w-0 truncate', !value && 'text-grey')}>
          {words}
        </span>
        <CalendarBlankIcon aria-hidden className="size-5 shrink-0" />
      </button>
      {open && (
        // biome-ignore lint/a11y/noStaticElementInteractions: Escape, from any day in it.
        <div
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            button.current?.focus();
          }}
          className="py-1"
        >
          <Month
            value={value}
            today={today}
            autoFocus={asked}
            onSelect={(day) => {
              onChange(day);
              setOpen(false);
              button.current?.focus();
            }}
          />
        </div>
      )}
    </Labelled>
  );
}
