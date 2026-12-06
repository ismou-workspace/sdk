import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretDownIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';
import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from './dropdown-menu.tsx';

export interface SelectOption {
  value: string;
  label: string;
  /** A small mark before the label (an icon, an avatar), in the list and on the button. */
  icon?: React.ReactNode;
  /** Options sharing a group are listed under its heading. */
  group?: string;
  /** What the choice is for, quietly after its label: in the list only, never on the button. */
  hint?: string;
}

export interface SelectButtonProps extends React.ComponentProps<typeof Button> {
  /**
   * Names what is chosen, e.g. a filter's "Level": shown alone, muted, until something is chosen
   * (`active`), then before the choice ("Level: Errors only").
   */
  label?: string;
  /** Something is chosen: with a `label`, the choice shows and the button darkens. */
  active?: boolean;
}

/**
 * The button of a select: a ghost button with the current choice and a caret. Put it in a
 * `DropdownMenuTrigger asChild` (or a `PopoverTrigger`), with `SelectOptions` in the content.
 */
export function SelectButton({
  label,
  active = false,
  className,
  children,
  ...props
}: SelectButtonProps) {
  const t = useSharedMessages();
  return (
    <Button
      variant="ghost"
      size="sm"
      data-active={active || undefined}
      className={cn(
        'max-w-64 font-normal',
        label && 'text-muted-foreground data-active:bg-accent data-active:text-foreground',
        className,
      )}
      {...props}
    >
      {label && (
        <span className={cn(active && 'sr-only sm:not-sr-only sm:text-muted-foreground')}>
          {active ? t.ui.select.labelled(label) : label}
        </span>
      )}
      {(!label || active) && children}
      <CaretDownIcon className="text-muted-foreground" />
    </Button>
  );
}

/** What a `SelectButton` shows for `option`: its mark and its label, truncated. */
export function SelectValue({ option }: { option: Pick<SelectOption, 'icon' | 'label'> }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {option.icon}
      <span className="truncate">{option.label}</span>
    </span>
  );
}

export interface SelectOptionsProps {
  value: string;
  options: readonly SelectOption[];
  /** Called with the picked value, only when it changed. */
  onValueChange: (value: string) => void;
  /** Listed first, alone: the choice of nothing ("All actions", "No label"). */
  emptyOption?: SelectOption;
}

/** The choices of a select, checked on the current one, grouped under headings when set. */
export function SelectOptions({ value, options, onValueChange, emptyOption }: SelectOptionsProps) {
  const groups = [...new Set(options.map(({ group }) => group))];
  return (
    <DropdownMenuRadioGroup
      value={value}
      onValueChange={(next) => next !== value && onValueChange(next)}
    >
      {emptyOption && (
        <DropdownMenuRadioItem value={emptyOption.value}>
          {emptyOption.icon}
          <span className="truncate">{emptyOption.label}</span>
        </DropdownMenuRadioItem>
      )}
      {groups.map((group, index) => (
        <React.Fragment key={group ?? 'ungrouped'}>
          {(emptyOption || index > 0) && <DropdownMenuSeparator />}
          {group && <DropdownMenuLabel>{group}</DropdownMenuLabel>}
          {options
            .filter((option) => option.group === group)
            .map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.icon}
                <span className="truncate">{option.label}</span>
                {option.hint && (
                  <span className="ms-auto ps-4 text-muted-foreground text-xs">{option.hint}</span>
                )}
              </DropdownMenuRadioItem>
            ))}
        </React.Fragment>
      ))}
    </DropdownMenuRadioGroup>
  );
}
