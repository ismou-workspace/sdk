import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { Ring } from '../feedback/ring.tsx';
import { cn } from '../lib/cn.ts';
import { CopySecretButton } from './copy-secret-button.tsx';
import { PassLine } from './line.tsx';

export interface ExpiringCodeProps {
  label: string;
  code: string;
  /** When it changes, in milliseconds since 1970. */
  until: number;
  /** How long a code lasts, in seconds. */
  period?: number;
  /** The time, for the catalogue: it doesn't run. */
  now?: number;
  onCopy?: ((value: string) => unknown) | undefined;
  className?: string;
}

/** Under this many seconds, waiting for the next is better. */
const SOON = 5;

/** A code that changes, and the time it has left. The next arrives in place. */
export function ExpiringCode({
  label,
  code,
  until,
  period = 30,
  now,
  onCopy,
  className,
}: ExpiringCodeProps) {
  const t = useSharedMessages();
  const [at, setAt] = React.useState(() => now ?? Date.now());
  React.useEffect(() => {
    if (now !== undefined) return;
    const timer = setInterval(() => setAt(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [now]);
  const left = Math.max(0, Math.ceil((until - (now ?? at)) / 1000));
  const soon = left < SOON;
  const half = Math.ceil(code.length / 2);
  return (
    <PassLine
      label={label}
      value={
        <span className={cn(soon && 'text-coral-ink')}>
          {code.slice(0, half)} {code.slice(half)}
        </span>
      }
      {...(className !== undefined && { className })}
    >
      <Ring
        value={(left / period) * 100}
        size={28}
        urgent={soon}
        label={t.ui.expiringCode.left(left)}
      />
      <CopySecretButton value={code} label={t.ui.secretRow.copy(label)} onCopy={onCopy} />
    </PassLine>
  );
}
