import * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface ChartProps {
  /** The answer, said before the drawing: "214 photos in August, the busiest month". */
  summary: string;
  bars: { id: string; label: string; value: number; text?: string }[];
  /** The one spoken of, in the full colour. */
  highlight?: string;
  className?: string;
}

/** Upright pills, all pale but the one spoken of. A tap, or the arrows, gives a bar's value. */
export function Chart({ summary, bars, highlight, className }: ChartProps) {
  const [picked, setPicked] = React.useState<number>();
  const most = Math.max(1, ...bars.map((bar) => bar.value));
  const said = (index: number) => {
    const bar = bars[index];
    return bar ? `${bar.label} : ${bar.text ?? bar.value}` : '';
  };
  const pick = (index: number) => setPicked(Math.min(bars.length - 1, Math.max(0, index)));
  const lit = picked ?? bars.findIndex((bar) => bar.id === highlight);
  return (
    <figure className={className}>
      <figcaption className="mb-5 text-balance text-subtitle">{summary}</figcaption>
      {/* biome-ignore lint/a11y/useSemanticElements: one drawing read as one, not a form's fields. */}
      <div
        role="group"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrows go from bar to bar.
        tabIndex={0}
        aria-label={bars.map((_, index) => said(index)).join(', ')}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          pick(Math.floor(((event.clientX - box.left) / box.width) * bars.length));
        }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          pick((picked ?? lit) + (event.key === 'ArrowLeft' ? -1 : 1));
        }}
        className="flex h-45 cursor-pointer gap-2"
      >
        {bars.map((bar, index) => (
          <div key={bar.id} aria-hidden className="flex min-w-0 flex-1 flex-col items-center">
            <div className="flex w-full flex-1 items-end justify-center">
              <span
                data-free-corners
                className={cn(
                  'block min-h-2 w-full max-w-7 rounded-full',
                  index === lit ? 'bg-tint' : 'bg-tint-soft',
                )}
                style={{ height: `${(bar.value / most) * 100}%` }}
              />
            </div>
            <span
              className={cn(
                'mt-1 truncate text-small',
                index === lit ? 'font-medium text-ink' : 'text-grey',
              )}
            >
              {bar.label}
            </span>
          </div>
        ))}
      </div>
      <p role="status" className="h-5 text-center text-small">
        {picked === undefined ? '' : said(picked)}
      </p>
    </figure>
  );
}
