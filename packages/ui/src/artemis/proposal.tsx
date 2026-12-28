import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';

export interface ProposalProps {
  /** Who it goes to: "To Granny Odile". */
  to: string;
  /** The exact verb. */
  verb: string;
  onAct: () => void;
  onEdit?: () => void;
  busy?: boolean;
  className?: string;
  /** Exactly what will leave. */
  children: React.ReactNode;
}

/** When she would rather have your agreement first: who, what, and one button. */
export function Proposal({
  to,
  verb,
  onAct,
  onEdit,
  busy = false,
  className,
  children,
}: ProposalProps) {
  const t = useSharedMessages().common;
  return (
    <div
      data-surface
      data-screen
      className={cn('w-full max-w-85 rounded-box bg-white p-7 shadow-rest', className)}
    >
      <small className="block text-grey text-small">{to}</small>
      <div className="mt-1 wrap-anywhere">{children}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="ink" onClick={onAct} busy={busy}>
          {verb}
        </Button>
        {onEdit && (
          <Button onClick={onEdit} disabled={busy}>
            {t.edit}
          </Button>
        )}
      </div>
    </div>
  );
}
