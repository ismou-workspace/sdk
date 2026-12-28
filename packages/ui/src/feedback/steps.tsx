import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CheckIcon, WarningIcon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';
import { Spinner } from './spinner.tsx';

export interface Step {
  id: string;
  label: string;
  state: 'done' | 'running' | 'todo' | 'failed';
}

/** What is done in order, without the person: done, running, to come. A failure stops the rest. */
export function Steps({ steps, className }: { steps: Step[]; className?: string }) {
  const t = useSharedMessages().ui.steps;
  return (
    <ol className={cn('grid gap-1 px-5 pt-2 pb-3', className)}>
      {steps.map((step) => (
        <li
          key={step.id}
          aria-current={step.state === 'running' ? 'step' : undefined}
          className={cn(
            'flex min-h-11 items-center gap-3',
            step.state === 'todo' && 'text-grey',
            step.state === 'running' && 'font-medium',
            step.state === 'failed' && 'text-coral-ink',
          )}
        >
          <span aria-hidden className="grid w-6 shrink-0 place-items-center">
            {step.state === 'done' && <CheckIcon weight="bold" className="size-5" />}
            {step.state === 'running' && <Spinner />}
            {step.state === 'failed' && <WarningIcon weight="bold" className="size-5" />}
            {step.state === 'todo' && <span className="size-2 rounded-full bg-edge" />}
          </span>
          <span>
            {step.label}
            <span className="sr-only">, {t[step.state]}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
