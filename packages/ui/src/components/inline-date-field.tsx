import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import { PencilSimpleIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { useId, useMemo, useRef, useState } from 'react';
import { cn } from '../lib/cn.ts';
import { Spinner } from './spinner.tsx';

type DatePart = 'day' | 'month' | 'year';

interface DateParts {
  day: string;
  month: string;
  year: string;
}

/** `YYYY-MM-DD`, or `--MM-DD` when the year is unknown (ISO 8601's notation, vCard's too). */
const DATE = /^(?:(\d{4})|-)-(\d{2})-(\d{2})$/;

const EMPTY: DateParts = { day: '', month: '', year: '' };

function partsOf(value: string): DateParts {
  const match = DATE.exec(value);
  if (!match) return EMPTY;
  const [, year = '', month = '', day = ''] = match;
  return { year, month, day: String(Number(day)) };
}

/**
 * The date the parts make: empty when they all are. Parts missing from a date that needs them
 * become zeros, which no calendar has: whoever validates the value refuses it, and says so.
 */
function dateOf({ day, month, year }: DateParts): string {
  if (!day && !month && !year) return '';
  return `${year ? year.padStart(4, '0') : '-'}-${month || '00'}-${day.padStart(2, '0')}`;
}

/** The order the parts are written in a region: day first in France, month first in the US... */
function orderOf(region: string): DatePart[] {
  try {
    const order = new Intl.DateTimeFormat(region)
      .formatToParts(new Date(2000, 10, 25))
      .map((part) => part.type)
      .filter((type): type is DatePart => type === 'day' || type === 'month' || type === 'year');
    if (new Set(order).size === 3) return order;
  } catch {
    // An unknown region: the usual order below.
  }
  return ['day', 'month', 'year'];
}

/** The date written out ("12 May 1990", "12 May" without a year); empty when it is none. */
function writtenOf(value: string, locale: string): string {
  const match = DATE.exec(value);
  if (!match) return '';
  const [, year, month = '', day = ''] = match;
  // A year without one is a leap year, so February 29th stays a date.
  const date = new Date(Date.UTC(year ? Number(year) : 2000, Number(month) - 1, Number(day)));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  }).format(date);
}

const CONTROL =
  'h-8 min-w-0 rounded-none border-0 border-input border-b bg-transparent px-px text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring aria-invalid:border-danger';

export interface InlineDateFieldProps {
  /** The saved date: `YYYY-MM-DD`, `--MM-DD` when the year is unknown, or empty. */
  value: string;
  /**
   * Saves a new date, in the same notation, or empty to clear it (called only when it changed).
   * A date missing its day or month is sent with zeros for them: the caller refuses it with an
   * `error`. While its promise is pending the field stays in edit mode, read-only, with a
   * spinner; a rejection keeps the field open with the draft.
   */
  onCommit: (value: string) => void | Promise<void>;
  /** Visible label above the date; also names the group of controls. */
  label?: React.ReactNode;
  /** Shown, muted, when there is no date. */
  placeholder?: string;
  /**
   * The region whose order the day, month and year follow (a BCP 47 tag: `fr-FR` puts the day
   * first, `en-US` the month). The device's by default.
   */
  region?: string;
  /** Error message under the field; marks the controls invalid. */
  error?: React.ReactNode;
  disabled?: boolean;
  /** The account may not change it: the date as plain text, under its label. */
  readOnly?: boolean;
  /** Called when Escape abandons the edit (the date is restored), e.g. to clear `error`. */
  onCancel?: () => void;
  /** Called when the field enters (`true`) or leaves (`false`) edit mode. */
  onEditingChange?: (editing: boolean) => void;
  /**
   * A Phosphor icon before the field, aligned with its value. `null` keeps the room empty, so
   * the field lines up with its neighbours that have an icon.
   */
  icon?: React.ReactNode;
  className?: string;
}

/**
 * A date edited in place, whose year may be left out (a birthday): written out at rest, as a
 * button; a click or keyboard focus turns it into three controls, a day, a month chosen in a
 * list and an optional year, in the order of the device's region. Enter, or focus leaving the
 * three, commits; Escape cancels and restores the date.
 */
export function InlineDateField({ icon, className, ...props }: InlineDateFieldProps) {
  if (icon === undefined) return <InlineDateFieldControl className={className} {...props} />;
  return (
    <div data-slot="inline-field-row" className={cn('flex min-w-0 items-start gap-3', className)}>
      <span aria-hidden className="mt-7 flex size-4 shrink-0 text-muted-foreground [&_svg]:size-4">
        {icon}
      </span>
      <InlineDateFieldControl className="flex-1" {...props} />
    </div>
  );
}

/** The field itself, without its icon. */
function InlineDateFieldControl({
  value,
  onCommit,
  label,
  placeholder,
  region,
  error,
  disabled = false,
  readOnly = false,
  onCancel,
  onEditingChange,
  className,
}: InlineDateFieldProps) {
  const t = useSharedMessages().ui.dateField;
  const locale = useLocale();
  const generatedId = useId();
  const labelId = `${generatedId}-label`;
  const valueId = `${generatedId}-value`;
  const errorId = `${generatedId}-error`;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<DateParts>(() => partsOf(value));
  const [pending, setPending] = useState(false);
  const display = useRef<HTMLButtonElement>(null);
  /** Set by a pointer press, so the focus that follows it isn't taken for keyboard focus. */
  const pointerFocus = useRef(false);
  /** Set when we return focus to the button ourselves, so it doesn't reopen the editor. */
  const programmaticFocus = useRef(false);
  /** Guards against a second commit (e.g. the blur that follows Enter) while one is running. */
  const busy = useRef(false);

  const order = useMemo(
    () => orderOf(region ?? (typeof navigator === 'undefined' ? locale : navigator.language)),
    [region, locale],
  );
  const months = useMemo(() => {
    const names = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
    return Array.from({ length: 12 }, (_, index) => ({
      value: String(index + 1).padStart(2, '0'),
      label: names.format(new Date(Date.UTC(2000, index, 1))),
    }));
  }, [locale]);
  const written = writtenOf(value, locale);

  const startEditing = () => {
    if (disabled || editing) return;
    setDraft(partsOf(value));
    setEditing(true);
    onEditingChange?.(true);
  };

  /** Leaves edit mode. `busy` stays set until the controls are gone, so their last blur is ignored. */
  const finish = (refocus: boolean) => {
    setEditing(false);
    onEditingChange?.(false);
    requestAnimationFrame(() => {
      busy.current = false;
      if (refocus) {
        // Focus events fire synchronously, so the flag only covers this call.
        programmaticFocus.current = true;
        display.current?.focus();
        programmaticFocus.current = false;
      }
    });
  };

  const commit = async (refocus: boolean) => {
    if (busy.current) return;
    busy.current = true;
    const next = dateOf(draft);
    if (next === value) {
      finish(refocus);
      return;
    }
    setPending(true);
    try {
      await onCommit(next);
      setPending(false);
      finish(refocus);
    } catch {
      // The caller owns the error message (`error`); the draft stays for a retry.
      setPending(false);
      busy.current = false;
    }
  };

  const cancel = () => {
    if (busy.current) return;
    busy.current = true;
    setDraft(partsOf(value));
    onCancel?.();
    finish(true);
  };

  const change = (part: DatePart, next: string) =>
    setDraft((current) => ({ ...current, [part]: next }));
  const digits = (part: DatePart) => (event: React.ChangeEvent<HTMLInputElement>) =>
    change(part, event.target.value.replace(/\D/g, ''));

  const describedBy = error ? errorId : undefined;

  if (readOnly) {
    return (
      <div data-slot="inline-field" className={cn('flex min-w-0 flex-col gap-1', className)}>
        {label && <span className="font-medium text-muted-foreground text-xs">{label}</span>}
        <span
          className={cn(
            'flex h-8 items-center truncate text-sm',
            !written && 'text-muted-foreground/70',
          )}
        >
          {written || '—'}
        </span>
      </div>
    );
  }

  const control = (part: DatePart, index: number) => {
    // The group opens on an explicit request (click or focus), so focus follows it.
    const common = {
      'aria-invalid': error ? true : undefined,
      'aria-describedby': describedBy,
      disabled: pending,
    } as const;
    if (part === 'month') {
      return (
        <select
          key={part}
          aria-label={t.month}
          value={draft.month}
          // biome-ignore lint/a11y/noAutofocus: focus moves into the editor the person opened.
          autoFocus={index === 0}
          onChange={(event) => change('month', event.target.value)}
          className={cn(CONTROL, 'min-w-0 flex-1')}
          {...common}
        >
          <option value="">{t.month}</option>
          {months.map((month) => (
            <option key={month.value} value={month.value}>
              {month.label}
            </option>
          ))}
        </select>
      );
    }
    const isDay = part === 'day';
    return (
      <input
        key={part}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={isDay ? 2 : 4}
        value={draft[part]}
        placeholder={isDay ? t.day : t.year}
        aria-label={isDay ? t.day : t.yearOptional}
        // biome-ignore lint/a11y/noAutofocus: focus moves into the editor the person opened.
        autoFocus={index === 0}
        onFocus={(event) => event.currentTarget.select()}
        onChange={digits(part)}
        className={cn(CONTROL, isDay ? 'w-10' : 'w-16')}
        {...common}
      />
    );
  };

  return (
    <div data-slot="inline-field" className={cn('flex min-w-0 flex-col gap-1', className)}>
      {label && (
        <span id={labelId} className="font-medium text-muted-foreground text-xs">
          {label}
        </span>
      )}
      {editing ? (
        // biome-ignore lint/a11y/useSemanticElements: a group of controls, not a fieldset.
        <div
          role="group"
          aria-labelledby={label ? labelId : undefined}
          aria-busy={pending || undefined}
          className="relative flex items-end gap-3 pr-6"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null))
              void commit(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.target as HTMLElement).tagName !== 'SELECT') {
              event.preventDefault();
              void commit(true);
            } else if (event.key === 'Escape') {
              event.preventDefault();
              cancel();
            }
          }}
        >
          {order.map(control)}
          {pending && <Spinner className="-translate-y-1/2 absolute top-1/2 right-0 size-3.5" />}
        </div>
      ) : (
        <button
          ref={display}
          type="button"
          disabled={disabled}
          aria-labelledby={label ? `${labelId} ${valueId}` : valueId}
          aria-describedby={describedBy}
          onPointerDown={() => {
            pointerFocus.current = true;
          }}
          onFocus={() => {
            const fromPointer = pointerFocus.current;
            const fromUs = programmaticFocus.current;
            pointerFocus.current = false;
            programmaticFocus.current = false;
            if (!fromPointer && !fromUs) startEditing();
          }}
          onClick={startEditing}
          className={cn(
            'group/inline-field -mx-px flex h-8 w-full min-w-0 items-center gap-2 border-transparent border-b px-px text-left text-sm outline-none transition-colors',
            'enabled:cursor-text enabled:hover:border-input enabled:hover:border-dashed',
            'focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60',
            error && 'border-danger',
          )}
        >
          <span id={valueId} className={cn('truncate', !written && 'text-muted-foreground/70')}>
            {written || placeholder || '—'}
          </span>
          {!disabled && (
            <PencilSimpleIcon
              aria-hidden
              className="ml-auto size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/inline-field:opacity-100"
            />
          )}
        </button>
      )}
      {error && (
        <p id={errorId} className="text-danger-foreground text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
