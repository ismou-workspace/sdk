import { CaretDownIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Menu } from '../act/menu.tsx';
import { cn } from '../lib/cn.ts';
import type { Choice, MenuItem } from '../lib/types.ts';
import { Media } from '../show/media.tsx';
import { describedBy, fieldBox, Labelled, type LabelledProps } from './labelled.tsx';

/** Past nine choices, the list has a line to search. */
const SEARCHED = 9;

export interface SelectProps<V extends string> extends Omit<LabelledProps, 'label'> {
  /** What is chosen: the field's name, or the pill's for a screen reader. */
  label: string;
  value: V | undefined;
  options: Choice<V>[];
  onChange: (value: V) => void;
  /** `field` in a form, `pill` in a row, `small` inside a field. */
  shape?: 'field' | 'pill' | 'small';
  /** Shown while nothing is chosen. */
  empty?: string;
  disabled?: boolean;
  id?: string;
}

const shapes = {
  field: cn(fieldBox, 'flex h-11 w-full items-center gap-2 rounded-control px-[18px] text-left'),
  pill: 'inline-flex h-11 min-w-0 max-w-full items-center gap-2 rounded-control bg-mist pr-4 pl-[18px] font-medium hoverable:bg-mist-deep disabled:opacity-[0.38]',
  small:
    'hit inline-flex h-8 max-w-37 shrink-0 items-center gap-1.5 rounded-small bg-mist pr-2.5 pl-[13px] font-medium text-small hoverable:bg-mist-deep disabled:opacity-[0.38]',
};

/** A button that shows the value and opens the choices. */
export function Select<V extends string>({
  label,
  help,
  error,
  className,
  value,
  options,
  onChange,
  shape = 'field',
  empty,
  disabled,
  id,
}: SelectProps<V>) {
  const own = React.useId();
  const buttonId = id ?? own;
  const chosen = options.find((option) => option.value === value);
  const items: MenuItem[] = options.map((option) => ({
    id: option.value,
    label: option.label,
    checked: option.value === value,
    ...(option.hint !== undefined && { hint: option.hint }),
    ...(option.media !== undefined && { media: option.media }),
    onSelect: () => onChange(option.value),
  }));
  const field = shape === 'field';
  const button = (
    <button
      type="button"
      id={buttonId}
      disabled={disabled}
      aria-label={field ? undefined : `${label}: ${chosen?.label ?? empty ?? ''}`}
      aria-labelledby={field ? `${buttonId}-label ${buttonId}-value` : undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(buttonId, { help, error })}
      className={cn(shapes[shape], !field && className)}
    >
      {chosen?.media && <Media {...chosen.media} size={24} />}
      <span id={`${buttonId}-value`} className={cn('min-w-0 truncate', !chosen && 'text-grey')}>
        {chosen?.label ?? empty}
      </span>
      <CaretDownIcon
        aria-hidden
        weight="bold"
        className={cn('ml-auto shrink-0', shape === 'small' ? 'size-3' : 'size-3.5')}
      />
    </button>
  );
  const menu = (
    <Menu
      items={items}
      trigger={button}
      search={options.length > SEARCHED}
      matchWidth={field}
      align={field ? 'start' : 'end'}
    />
  );
  return field ? (
    <Labelled id={buttonId} label={label} help={help} error={error} className={className}>
      {menu}
    </Labelled>
  ) : (
    menu
  );
}
