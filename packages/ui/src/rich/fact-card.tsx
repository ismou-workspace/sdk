import { cn } from '../lib/cn.ts';

export interface FactCardProps {
  title: string;
  detail?: string;
  /** The ones that count are `strong`: two at most. */
  facts: readonly { label: string; value: string; strong?: boolean }[];
  className?: string;
}

/** A thing and its numbers. */
export function FactCard({ title, detail, facts, className }: FactCardProps) {
  return (
    <div
      data-surface
      className={cn('w-full max-w-125 rounded-box bg-white px-5 pt-5 pb-2 shadow-rest', className)}
    >
      <b className="block font-medium text-reading">{title}</b>
      {detail && <small className="block text-grey text-small">{detail}</small>}
      <dl className="mt-3">
        {facts.map((fact) => (
          <div
            key={fact.label}
            className="flex min-h-11 items-center justify-between gap-4 border-line border-t"
          >
            <dt className="text-grey">{fact.label}</dt>
            <dd className={cn('text-right wrap-anywhere', fact.strong && 'font-medium')}>
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
