import { useSharedMessages } from '@ismou-workspace/translations/react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';
import { useDelayed } from '../lib/use-delayed.ts';
import { Empty } from './empty.tsx';
import { Spinner } from './spinner.tsx';

export type PageStateKind =
  | 'loading'
  | 'notFound'
  | 'pageNotFound'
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
  /** A quieter verb beside it, "Go back" by default: a page that broke has two. */
  secondary?: { label?: string; onAct: () => void };
  className?: string;
}

/**
 * A page with nothing to show: loading, nothing found, a page that is not there, gone, forbidden,
 * broken, session over. The head and the bar stay: one is never stuck. No code, drawing or excuse.
 */
export function PageState({ state, title, text, action, secondary, className }: PageStateProps) {
  const shared = useSharedMessages();
  const t = shared.ui.pageState[state];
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
  const buttons = [
    action && label !== undefined && (
      <Button key="act" variant="ink" onClick={action.onAct}>
        {label}
      </Button>
    ),
    secondary && (
      <Button key="back" variant="white" onClick={secondary.onAct}>
        {secondary.label ?? shared.platform.state.goBack}
      </Button>
    ),
  ];
  return (
    <Empty
      title={title ?? t.title}
      {...(className !== undefined && { className })}
      {...(buttons.some(Boolean) && { action: buttons })}
    >
      {body}
    </Empty>
  );
}
