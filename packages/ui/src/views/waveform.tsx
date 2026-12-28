import { cn } from '../lib/cn.ts';

/** The shape of a sound: one bar per level (0 to 1), in the tint around it. */
export function Waveform({ levels, className }: { levels: readonly number[]; className?: string }) {
  return (
    <span aria-hidden className={cn('flex items-center justify-center gap-1', className)}>
      {levels.map((level, index) => (
        <span
          key={index}
          className="min-h-1.5 max-w-2.5 flex-1 rounded-full bg-tint"
          style={{ height: `${Math.round(level * 100)}%` }}
        />
      ))}
    </span>
  );
}
