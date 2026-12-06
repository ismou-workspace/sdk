import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';

export interface BranchPickerProps {
  /** Which version shows, from 1. */
  index: number;
  /** How many versions there are: with a single one, nothing shows. */
  count: number;
  onPrevious: () => void;
  onNext: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Steps through the versions of one thing (the answers to a message, a message edited): the
 * arrows, and where the shown one stands, "2 / 3".
 */
export function BranchPicker({
  index,
  count,
  onPrevious,
  onNext,
  disabled = false,
  className,
}: BranchPickerProps) {
  const t = useSharedMessages().ui.branchPicker;
  if (count <= 1) return null;
  return (
    <div
      data-slot="branch-picker"
      className={cn('flex items-center text-muted-foreground text-xs', className)}
    >
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={t.previous}
        title={t.previous}
        disabled={disabled || index <= 1}
        onClick={onPrevious}
      >
        <CaretLeftIcon />
      </Button>
      <span className="min-w-8 text-center tabular-nums" title={t.position(index, count)}>
        {index} / {count}
      </span>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={t.next}
        title={t.next}
        disabled={disabled || index >= count}
        onClick={onNext}
      >
        <CaretRightIcon />
      </Button>
    </div>
  );
}
