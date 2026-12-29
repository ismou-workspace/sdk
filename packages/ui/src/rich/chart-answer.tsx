import { TrendDownIcon, TrendUpIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Badge } from '../show/badge.tsx';

export interface ChartPoint {
  label: string;
  value: number;
  /** The value as written: "228 kWh". */
  text: string;
}

export interface ChartAnswerProps {
  /** What is measured: "Electricity, in August". */
  label: string;
  /** The value, first. */
  value: string;
  /** Where it comes from. `good` news is green, whether it rose or fell. */
  trend?: { text: string; rising: boolean; good?: boolean };
  points: readonly ChartPoint[];
  /** Bars, or a curve. */
  shape?: 'bars' | 'line';
  /** Inside a bubble: no card of its own. */
  flat?: boolean;
  className?: string;
}

/** A value, then its curve: the last point in ink, a tap on one gives its value. */
export function ChartAnswer({
  label,
  value,
  trend,
  points,
  shape = 'bars',
  flat = false,
  className,
}: ChartAnswerProps) {
  const [picked, setPicked] = React.useState<number>();
  const most = Math.max(1, ...points.map((point) => point.value));
  const last = points.length - 1;
  const x = (index: number) => (last ? (index / last) * 100 : 50);
  const y = (point: ChartPoint) => 100 - (point.value / most) * 90;
  const line = points.map((point, index) => `${x(index)},${y(point)}`).join(' ');
  return (
    <figure
      {...(!flat && { 'data-surface': '' })}
      className={cn(
        'w-full max-w-115',
        flat ? 'p-0' : 'rounded-box bg-white p-5 shadow-rest',
        className,
      )}
    >
      <figcaption>
        <span className="block text-grey text-small">{label}</span>
        <span className="flex flex-wrap items-center gap-2">
          <b className="font-medium text-title">{value}</b>
          {trend && (
            <Badge
              tone={trend.good ? 'success' : 'neutral'}
              icon={trend.rising ? TrendUpIcon : TrendDownIcon}
            >
              {trend.text}
            </Badge>
          )}
        </span>
      </figcaption>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {points.map((point) => (
            <tr key={point.label}>
              <th scope="row">{point.label}</th>
              <td>{point.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="relative mt-3 h-40">
        {shape === 'line' && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <polygon points={`0,100 ${line} 100,100`} className="fill-blue-soft" />
            <polyline
              points={line}
              vectorEffect="non-scaling-stroke"
              className="fill-none stroke-2 stroke-blue"
            />
          </svg>
        )}
        {shape === 'line' && points[last] && (
          <span
            aria-hidden
            data-free-corners
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink"
            style={{ left: '100%', top: `${y(points[last])}%` }}
          />
        )}
        <div className="relative flex h-full">
          {points.map((point, index) => (
            <button
              key={point.label}
              type="button"
              aria-label={`${point.label}: ${point.text}`}
              aria-pressed={picked === index}
              onClick={() => setPicked(index)}
              onPointerEnter={() => setPicked(index)}
              onKeyDown={(event) => {
                const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
                const next = step && event.currentTarget.parentElement?.children[index + step];
                if (step && next instanceof HTMLElement) {
                  event.preventDefault();
                  next.focus();
                  setPicked(index + step);
                }
              }}
              className="flex h-full min-w-0 flex-1 items-end justify-center"
            >
              {shape === 'bars' && (
                <span
                  data-free-corners
                  className={cn(
                    'block w-full max-w-5 rounded-full',
                    index === (picked ?? last) ? 'bg-blue' : 'bg-blue-soft',
                  )}
                  style={{ height: `${(point.value / most) * 100}%` }}
                />
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 flex justify-between gap-2 text-grey text-small">
        {shape === 'bars' ? (
          points.map((point) => (
            <span key={point.label} className="min-w-0 flex-1 truncate text-center">
              {point.label}
            </span>
          ))
        ) : (
          <>
            <span>{points[0]?.label}</span>
            <span>{points[last]?.label}</span>
          </>
        )}
      </div>
      <p role="status" className="h-5 text-center text-small">
        {picked !== undefined && points[picked]
          ? `${points[picked].label}: ${points[picked].text}`
          : ''}
      </p>
    </figure>
  );
}
