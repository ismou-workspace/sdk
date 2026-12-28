import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ClockIcon, WarningIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { Notice, type NoticeProps } from '../feedback/notice.tsx';
import { cn } from '../lib/cn.ts';

/** `late`: still trying. `failed`: given up after 5 days. */
export type DeliveryState = 'late' | 'failed';

/** In a list: one word before the subject. */
export function DeliveryWord({ state }: { state: DeliveryState }) {
  const t = useSharedMessages().ui.delivery;
  return (
    <b className={cn('mr-1 font-medium', state === 'failed' && 'text-coral-ink')}>{t[state]}</b>
  );
}

/** In the mail: what blocks, what happens next, and one action. */
export function DeliveryStatus({
  state,
  action,
  className,
  children,
}: {
  state: DeliveryState;
  action?: NoticeProps['action'];
  className?: string;
  /** The sentence. */
  children: React.ReactNode;
}) {
  const t = useSharedMessages().ui.delivery;
  return (
    <Notice
      tone={state === 'late' ? 'warning' : 'danger'}
      icon={state === 'late' ? ClockIcon : WarningIcon}
      title={state === 'late' ? t.lateTitle : t.failedTitle}
      {...(action && { action })}
      {...(className !== undefined && { className })}
    >
      {children}
    </Notice>
  );
}
