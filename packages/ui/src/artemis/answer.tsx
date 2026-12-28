import type * as React from 'react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';
import { Artemis, type ArtemisState } from './artemis.tsx';

export interface AnswerProps {
  state?: ArtemisState;
  /** See, undo: what goes with what she did. */
  actions?: { label: string; onAct: () => void }[];
  className?: string;
  /** One to three sentences, then the things themselves. */
  children: React.ReactNode;
}

/** Her answer in any app, above the bar: nobody changes screen for it. */
export function Answer({ state = 'shows', actions, className, children }: AnswerProps) {
  return (
    <div
      data-surface
      role="status"
      className={cn('flex w-full gap-3 rounded-box bg-white p-3 shadow-float', className)}
    >
      <Artemis state={state} size={44} follows={false} />
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 py-2">
        {children}
        {actions && actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {actions.map((action, index) => (
              <Button
                key={action.label}
                variant={index === 0 ? 'mist' : 'bare'}
                onClick={action.onAct}
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
