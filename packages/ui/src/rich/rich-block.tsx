import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { Notice } from '../feedback/notice.tsx';
import { Spinner } from '../feedback/spinner.tsx';
import { cn } from '../lib/cn.ts';
import { CodeBlock } from '../show/code-block.tsx';

export interface RichBlockProps {
  /** Still coming: its shape is there, saying what. */
  coming?: string | undefined;
  /** It can't be drawn: what she had written is shown. */
  failed?: string | undefined;
  className?: string;
  children?: React.ReactNode;
}

/** What is no text stands in the thread as a message of its own, without a bubble around. */
export function RichBlock({ coming, failed, className, children }: RichBlockProps) {
  const t = useSharedMessages().ui.richBlock;
  const frame = cn('w-full max-w-115 min-w-0 phone:max-w-full', className);
  if (coming !== undefined) {
    return (
      <div
        role="status"
        className={cn(frame, 'flex h-45 items-center justify-center gap-2 rounded-box bg-mist')}
      >
        <Spinner />
        <span className="text-grey text-small">{coming}</span>
      </div>
    );
  }
  if (failed !== undefined) {
    return (
      <div className={cn(frame, 'grid grid-cols-1 gap-2')}>
        <Notice tone="warning" title={t.failed}>
          {t.written}
        </Notice>
        <CodeBlock code={failed} />
      </div>
    );
  }
  return <div className={frame}>{children}</div>;
}
