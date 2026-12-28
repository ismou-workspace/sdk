import { useSharedMessages } from '@ismou-workspace/translations/react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';
import { useDelayed } from '../lib/use-delayed.ts';
import { Empty } from './empty.tsx';
import { Spinner } from './spinner.tsx';

export type PageStateKind =
  | 'loading'
  | 'notFound'
  | 'gone'
  | 'forbidden'
  | 'broken'
  | 'sessionOver';

export interface PageStateProps {
  state: PageStateKind;
  /** What happens, in the app's words; the platform's by default. */
  title?: string;
  /** What to do. */
  text?: string;
  /** One verb. */
  action?: { label?: string; onAct: () => void };
  className?: string;
}

/**
 * A page with nothing to show: loading, nothing found, gone, forbidden, broken, session over. The
 * head and the bar stay: one is never stuck. No code, drawing or excuse.
 */
export function PageState({ state, title, text, action, className }: PageStateProps) {
  const t = useSharedMessages().ui.pageState[state];
  const late = useDelayed();
  const body = text ?? t.text;
  if (state === 'loading') {
    if (!late) return null;
    return (
      <div
        role="status"
        className={cn('grid justify-items-center gap-2 px-7 py-18 text-center', className)}
      >
        <Spinner />
        <b className="text-balance font-medium text-title">{title ?? t.title}</b>
        <p className="text-grey">{body}</p>
      </div>
    );
  }
  const label = action?.label ?? ('action' in t ? t.action : undefined);
  return (
    <Empty
      title={title ?? t.title}
      {...(className !== undefined && { className })}
      {...(action &&
        label !== undefined && {
          action: (
            <Button variant="ink" onClick={action.onAct}>
              {label}
            </Button>
          ),
        })}
    >
      {body}
    </Empty>
  );
}
