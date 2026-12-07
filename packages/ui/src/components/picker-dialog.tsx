import { useSharedMessages } from '@ismou-workspace/translations/react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';
import { Checkbox } from './checkbox.tsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog.tsx';
import { Identity } from './identity.tsx';
import { Input } from './input.tsx';
import { Spinner } from './spinner.tsx';

export interface PickerOption {
  id: string;
  title: string;
  /** Its picture or icon, before the title. */
  media?: React.ReactNode;
  /** Beside the title: where it comes from (a `SourceBadge`). */
  badge?: React.ReactNode;
  /** Under the title, muted. */
  description?: React.ReactNode;
}

export interface PickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** E.g. "Add events". */
  title: string;
  description?: React.ReactNode;
  search: string;
  onSearchChange: (search: string) => void;
  /** Names the search field, and stands in it while empty. */
  searchLabel: string;
  /** The options matching the search; `undefined` while the first ones load. */
  options: readonly PickerOption[] | undefined;
  /** Newer options are on their way: the list stays, marked busy. */
  refreshing?: boolean;
  /** The ids picked so far, across searches. */
  selected: ReadonlySet<string>;
  onSelectedChange: (id: string, selected: boolean) => void;
  /** At most this many: past it, the other rows can't be picked. */
  max?: number;
  /** Shown when no option matches. */
  emptyText: string;
  /** Shown above the list: why some or all options are missing. */
  notice?: React.ReactNode;
  /** The button answering the picked options ("Add 2"). */
  confirmLabel: string;
  onConfirm: () => void;
}

/**
 * Picks several things from a searched list: a search field, a list of rows to tick, and a
 * button answering what is picked. Holds no data: the app's search feeds it (see
 * `EntityPickerDialog` in `@ismou-workspace/app-react`).
 */
export function PickerDialog({
  open,
  onOpenChange,
  title,
  description,
  search,
  onSearchChange,
  searchLabel,
  options,
  refreshing = false,
  selected,
  onSelectedChange,
  max,
  emptyText,
  notice,
  confirmLabel,
  onConfirm,
}: PickerDialogProps) {
  const t = useSharedMessages();
  const searchId = React.useId();
  const full = max !== undefined && selected.size >= max;

  function renderOptions() {
    if (!options) return <Spinner aria-label={t.common.loading} className="mx-auto my-6" />;
    if (options.length === 0) {
      return <p className="py-6 text-center text-muted-foreground text-sm">{emptyText}</p>;
    }
    return (
      <ul
        aria-label={title}
        aria-busy={refreshing || undefined}
        className={cn('flex flex-col transition-opacity', refreshing && 'opacity-60')}
      >
        {options.map((option) => {
          const checked = selected.has(option.id);
          const id = `${searchId}-${option.id}`;
          return (
            <li key={option.id}>
              <label
                htmlFor={id}
                className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-accent has-disabled:cursor-default has-disabled:opacity-50 has-disabled:hover:bg-transparent"
              >
                <Checkbox
                  id={id}
                  checked={checked}
                  disabled={!checked && full}
                  onCheckedChange={(value) => onSelectedChange(option.id, value === true)}
                />
                <Identity
                  className="min-w-0 flex-1"
                  media={option.media}
                  title={option.title}
                  badge={option.badge}
                  description={option.description}
                />
              </label>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="truncate leading-normal">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            {searchLabel}
          </label>
          <MagnifyingGlassIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={searchId}
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchLabel}
            autoComplete="off"
            className="pl-9"
          />
        </div>
        {notice}
        <div className="max-h-80 overflow-y-auto">{renderOptions()}</div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t.common.cancel}</Button>
          </DialogClose>
          <Button disabled={selected.size === 0} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
