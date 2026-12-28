import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import { Ring } from '../feedback/ring.tsx';
import { cn } from '../lib/cn.ts';

/** What the conversation weighs, for who runs the house, in developer mode only. */
export function ContextGauge({
  value,
  paused = false,
  onPress,
  className,
}: {
  /** 0 to 100. */
  value: number;
  paused?: boolean;
  onPress?: () => void;
  className?: string;
}) {
  const t = useSharedMessages().ui.contextGauge;
  const locale = useLocale();
  const written = paused
    ? t.paused
    : (value / 100).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 0 });
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={t.label(written)}
      className={cn(
        'hit inline-flex h-8 items-center gap-2 rounded-full bg-white pr-3 pl-1 text-small tabular-nums shadow-float',
        paused && 'text-coral-ink',
        className,
      )}
    >
      <Ring value={paused ? 100 : value} size={24} />
      {written}
    </button>
  );
}
