import { useSharedMessages } from '@ismou-workspace/translations/react';
import { cn } from '../lib/cn.ts';
import { CopyButton } from './copy-button.tsx';

/** One line to carry elsewhere: an address, a key shown once. */
export function CopyLine({
  label,
  value,
  className,
}: {
  /** What it is. */
  label: string;
  value: string;
  className?: string;
}) {
  const t = useSharedMessages().ui.copyRecord;
  return (
    <div className={cn('flex min-h-11 items-center gap-3', className)}>
      <span className="min-w-0 flex-1 select-all break-all py-2 font-mono text-code">{value}</span>
      <CopyButton value={value} label={t.copyLine(label)} />
    </div>
  );
}
