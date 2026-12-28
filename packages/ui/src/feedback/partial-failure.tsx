import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { Notice } from './notice.tsx';

export interface PartialFailureProps {
  /** The sources that don't answer: one notice even for two. */
  sources: string[];
  /** What is missing and what is there, in the app's words. */
  title?: string;
  onRetry: () => void;
  className?: string;
  children?: React.ReactNode;
}

/** Part of a page is missing: what is there stays, one notice says what isn't. */
export function PartialFailure({
  sources,
  title,
  onRetry,
  className,
  children,
}: PartialFailureProps) {
  const t = useSharedMessages();
  return (
    <Notice
      tone="danger"
      title={title ?? t.ui.partialFailure.title(sources)}
      action={{ label: t.common.retry, onAct: onRetry }}
      {...(className !== undefined && { className })}
    >
      {children ?? t.ui.partialFailure.rest}
    </Notice>
  );
}
