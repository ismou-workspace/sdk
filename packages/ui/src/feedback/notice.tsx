import type { StatusTone } from '@ismou-workspace/contracts';
import { CheckIcon, type Icon, InfoIcon, WarningIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { linkStyles } from '../act/link.tsx';
import { cn } from '../lib/cn.ts';

const TONES: Record<StatusTone, { ground: string; icon: Icon }> = {
  neutral: { ground: 'bg-mist', icon: InfoIcon },
  info: { ground: 'bg-blue-soft', icon: InfoIcon },
  success: { ground: 'bg-mint-soft', icon: CheckIcon },
  warning: { ground: 'bg-butter-soft', icon: WarningIcon },
  danger: { ground: 'bg-coral-soft', icon: WarningIcon },
};

export interface NoticeProps {
  tone?: StatusTone;
  icon?: Icon;
  title?: string;
  /** The one thing to do, drawn as a link. */
  action?: { label: string } & ({ href: string } | { onAct: () => void });
  /** Inside a box, at 8 from its edge. */
  small?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/** A lasting situation, at the top of its page. It leaves when solved, not when closed. */
export function Notice({
  tone = 'info',
  icon,
  title,
  action,
  small = false,
  className,
  children,
}: NoticeProps) {
  const Drawing = icon ?? TONES[tone].icon;
  const actionClass = cn(
    linkStyles,
    'inline-flex min-h-11 shrink-0 items-center px-2 phone:-my-2 phone:ml-6',
  );
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-center gap-3 px-5 py-4 phone:flex-wrap',
        small ? 'rounded-inner text-small' : 'rounded-box',
        TONES[tone].ground,
        className,
      )}
    >
      <Drawing
        aria-hidden
        weight={tone === 'success' ? 'bold' : 'regular'}
        className="size-5 shrink-0"
      />
      <div className="flex-1 phone:basis-[calc(100%-40px)]">
        {title && <b className="block font-medium">{title}</b>}
        {children}
      </div>
      {action &&
        ('href' in action ? (
          <a href={action.href} className={actionClass}>
            {action.label}
          </a>
        ) : (
          <button type="button" onClick={action.onAct} className={actionClass}>
            {action.label}
          </button>
        ))}
    </div>
  );
}
