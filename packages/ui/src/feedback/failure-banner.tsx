import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { Notice } from './notice.tsx';

export interface FailureBannerProps {
  /** What did not load, in the app's words. */
  title: string;
  onRetry: () => void;
  className?: string;
  children?: React.ReactNode;
}

/** A load that failed, inline where it was: a coral banner with the one thing to do, "Try again". */
export function FailureBanner({ title, onRetry, className, children }: FailureBannerProps) {
  const t = useSharedMessages().common;
  return (
    <Notice
      tone="danger"
      title={title}
      action={{ label: t.retry, onAct: onRetry }}
      {...(className !== undefined && { className })}
    >
      {children}
    </Notice>
  );
}
