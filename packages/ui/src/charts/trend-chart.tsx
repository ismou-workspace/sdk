import { TrendDownIcon, TrendUpIcon } from '@phosphor-icons/react';
import * as React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
} from 'recharts';
import { Badge } from '../components/badge.tsx';
import { cn } from '../lib/cn.ts';

export interface TrendChartProps {
  /** What is measured ("Brent oil"). */
  label: string;
  /** Its current value, as it should read ("$82"). */
  value: string;
  /** How it moved over the period ("+4.1%"). */
  delta?: string;
  /** Which way it went; read from the points when left out. */
  trend?: 'up' | 'down' | 'flat';
  /** Whether going up is good news (sales) or bad (a price paid): colours the delta. */
  upIsGood?: boolean;
  /** The values over time, oldest first (two at least). */
  points: readonly number[];
  /** What each point stands for ("Jul", "Aug"…), shown under the chart and on hover. */
  labels?: readonly string[];
  /** Put before or after each value on hover: a currency symbol before, any other unit after. */
  unit?: string;
  /** A filled line (the default) or bars, one per point. */
  variant?: 'area' | 'bars';
  className?: string;
}

interface ChartPoint {
  label: string;
  value: number;
}

const CURRENCIES = new Set(['$', '€', '£', '¥', '₹', '₩', '₽', 'CHF']);

function withUnit(value: number, unit: string | undefined): string {
  const number = value.toLocaleString();
  if (!unit) return number;
  return CURRENCIES.has(unit) ? `${unit}${number}` : `${number} ${unit}`;
}

function trendOf(points: readonly number[]): 'up' | 'down' | 'flat' {
  const first = points[0] ?? 0;
  const last = points[points.length - 1] ?? 0;
  if (last > first) return 'up';
  if (last < first) return 'down';
  return 'flat';
}

function PointTooltip({ active, payload, unit }: TooltipContentProps & { unit?: string }) {
  const point = payload?.[0]?.payload as ChartPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="flex flex-col rounded-md border bg-popover px-2.5 py-1.5 text-popover-foreground text-xs shadow-md">
      <span className="text-muted-foreground">{point.label}</span>
      <span className="font-medium tabular-nums">{withUnit(point.value, unit)}</span>
    </div>
  );
}

/**
 * A figure and how it moved: its name, its current value and change, over a small chart of its
 * values in time, drawn in the app's primary colour.
 */
export function TrendChart({
  label,
  value,
  delta,
  trend,
  upIsGood = true,
  points,
  labels,
  unit,
  variant = 'area',
  className,
}: TrendChartProps) {
  // An SVG reference (`url(#…)`) takes plain characters only.
  const gradientId = `trend-${React.useId().replace(/[^\w-]/g, '')}`;
  const data: ChartPoint[] = points.map((point, index) => ({
    label: labels?.[index] ?? String(index + 1),
    value: point,
  }));
  const direction = trend ?? trendOf(points);
  const good = direction === 'flat' ? undefined : (direction === 'up') === upIsGood;

  const axis = (
    <XAxis
      dataKey="label"
      hide={!labels}
      axisLine={false}
      tickLine={false}
      interval="preserveStartEnd"
      tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
    />
  );
  const tooltip = (
    <Tooltip
      cursor={variant === 'bars' ? { fill: 'var(--muted)' } : { stroke: 'var(--border)' }}
      content={(props) => <PointTooltip {...props} unit={unit} />}
    />
  );

  return (
    <figure
      data-slot="trend-chart"
      className={cn('flex flex-col gap-3 rounded-xl border bg-card p-4', className)}
    >
      <figcaption className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground text-sm">{label}</span>
          <span className="font-semibold text-2xl tabular-nums tracking-tight">{value}</span>
        </div>
        {delta && (
          <Badge
            variant={good === undefined ? 'secondary' : good ? 'success' : 'danger'}
            className="tabular-nums"
          >
            {direction === 'up' && <TrendUpIcon aria-hidden />}
            {direction === 'down' && <TrendDownIcon aria-hidden />}
            {delta}
          </Badge>
        )}
      </figcaption>
      <div className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          {variant === 'bars' ? (
            <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              {axis}
              {tooltip}
              <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          ) : (
            <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              {axis}
              {tooltip}
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--primary)"
                strokeWidth={2}
                fill={`url(#${gradientId})`}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
