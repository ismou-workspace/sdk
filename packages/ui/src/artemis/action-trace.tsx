import { useSharedMessages } from '@ismou-workspace/translations/react';
import { linkStyles } from '../act/link.tsx';
import { cn } from '../lib/cn.ts';
import { AppIcon } from '../show/app-icon.tsx';

export interface ActionTraceItem {
  id: string;
  /** The app's icon. */
  app: string;
  /** The gesture: "Opened on Friday 4 September". */
  text: string;
  /** The ways on: see when the thing is elsewhere, undo when it can be. */
  ways?: readonly { kind: 'undo' | 'see'; onAct: () => void; disabled?: boolean }[];
  /** Taken back: the text is struck through, and said so. */
  undone?: boolean;
}

/** What she just did on the page, under her answer: a line per gesture. */
export function ActionTrace({
  items,
  className,
}: {
  items: readonly ActionTraceItem[];
  className?: string;
}) {
  const t = useSharedMessages();
  return (
    <ul className={cn('grid gap-3', className)}>
      {items.map((item) => (
        <li key={item.id} className="flex min-h-8 items-center gap-2 text-grey text-small">
          <AppIcon src={item.app} size={24} />
          <span className="min-w-0">
            {item.undone ? (
              <>
                <del>{item.text}</del> {t.ui.actionTrace.undone}
              </>
            ) : (
              item.text
            )}
          </span>
          {item.ways?.map((way) => (
            <button
              key={way.kind}
              type="button"
              onClick={way.onAct}
              disabled={way.disabled}
              className={cn(
                linkStyles,
                'relative shrink-0 text-ink after:absolute after:-inset-x-3 after:-inset-y-3',
              )}
            >
              {way.kind === 'undo' ? t.common.undo : t.ui.actionTrace.see}
            </button>
          ))}
        </li>
      ))}
    </ul>
  );
}
