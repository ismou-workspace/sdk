import { useSharedMessages } from '@ismou-workspace/translations/react';
import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** What is counted. */
  label: string;
  /** The number as said: "3 days". */
  format?: (value: number) => string;
  className?: string;
}

const half = 'hoverable:bg-mist-deep';

/** A count, one step down or up. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  label,
  format = String,
  className,
}: StepperProps) {
  const t = useSharedMessages().ui.stepper;
  return (
    // biome-ignore lint/a11y/useSemanticElements: two buttons and a number, not form fields.
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex w-fit items-center rounded-control bg-mist', className)}
    >
      <IconButton
        icon={MinusIcon}
        weight="bold"
        label={t.less}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
        className={half}
      />
      <output className="min-w-8 text-center font-medium tabular-nums">{format(value)}</output>
      <IconButton
        icon={PlusIcon}
        weight="bold"
        label={t.more}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
        className={half}
      />
    </div>
  );
}
