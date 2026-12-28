import { useLocale } from '@ismou-workspace/translations/react';
import { CaretDownIcon, type Icon, WarningIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface TraceStep {
  id: string;
  icon: Icon;
  label: string;
  /** Since the start, and how long it took, in seconds. */
  at: number;
  took: number;
  /** Why it failed: in coral, under it. */
  failed?: string;
  /** What more there is to say: the line opens. */
  details?: React.ReactNode;
}

/** Everything read, searched and changed, in order, with the time it took. */
export function Trace({ steps, className }: { steps: readonly TraceStep[]; className?: string }) {
  const locale = useLocale();
  const seconds = (value: number) =>
    value.toLocaleString(locale, {
      style: 'unit',
      unit: 'second',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  return (
    <ol className={cn('grid gap-1', className)}>
      {steps.map((step) => {
        const Drawing = step.failed ? WarningIcon : step.icon;
        const opens = step.details !== undefined || step.failed !== undefined;
        const line = (
          <>
            <span
              data-free-corners
              className={cn(
                'grid size-10 shrink-0 place-items-center rounded-image bg-mist-deep',
                step.failed && 'text-coral-ink',
              )}
            >
              <Drawing aria-hidden className="size-5" />
            </span>
            <span className="min-w-0 flex-1 font-medium">{step.label}</span>
            <span className="shrink-0 text-grey text-small tabular-nums">{seconds(step.took)}</span>
          </>
        );
        return (
          <li key={step.id} className="grid grid-cols-[52px_minmax(0,1fr)] phone:grid-cols-1">
            <span className="flex h-14 items-center text-grey text-small tabular-nums phone:hidden">
              {seconds(step.at)}
            </span>
            {opens ? (
              <details open={step.failed !== undefined} className="group/step min-w-0">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-inner p-2 hoverable:bg-veil [&::-webkit-details-marker]:hidden">
                  {line}
                  <CaretDownIcon
                    aria-hidden
                    weight="bold"
                    className="size-4 shrink-0 group-open/step:rotate-180"
                  />
                </summary>
                <div className="pb-2 pl-15">
                  {step.failed && <p className="text-coral-ink text-small">{step.failed}</p>}
                  {step.details}
                </div>
              </details>
            ) : (
              <div className="flex min-h-14 items-center gap-3 p-2">
                {line}
                <span className="size-4 shrink-0" />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
