import { Button } from '../act/button.tsx';
import { Ring } from '../feedback/ring.tsx';
import { cn } from '../lib/cn.ts';

export interface SummaryProps {
  /** 0 to 100, drawn by the ring. */
  value: number;
  /** The sentence that gives the number. */
  title: string;
  detail?: string;
  action?: { label: string; onAct: () => void };
  className?: string;
}

/** A ring, a sentence, one gesture: one per page, on top. */
export function Summary({ value, title, detail, action, className }: SummaryProps) {
  return (
    <div
      data-surface
      className={cn(
        'flex flex-wrap items-center gap-5 rounded-box bg-white p-7 shadow-rest',
        className,
      )}
    >
      <Ring value={value} size={88} />
      <div className="min-w-45 flex-1">
        <b className="block text-subtitle">{title}</b>
        {detail && <p>{detail}</p>}
      </div>
      {action && (
        <Button onClick={action.onAct} className="phone:w-full">
          {action.label}
        </Button>
      )}
    </div>
  );
}
