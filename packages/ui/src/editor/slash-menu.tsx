import { useSharedMessages } from '@ismou-workspace/translations/react';
import type { Icon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';

export type BlockFamily = 'text' | 'lists' | 'insert';

export interface Block {
  id: string;
  label: string;
  icon: Icon;
  family: BlockFamily;
  /** What could have been typed instead (`#`, `[]`). */
  typed?: string;
}

export interface SlashMenuProps {
  /** The blocks matching what follows the `/`, those of one family together. */
  blocks: readonly Block[];
  /** The one Enter takes: the editor keeps the focus and moves it with the arrows. */
  active: number;
  onActive?: (index: number) => void;
  onPick: (block: Block) => void;
  /** Under the caret, in the editor's box; in the flow without. A sheet on a phone. */
  at?: { top: number; left: number } | undefined;
  className?: string;
}

/** The blocks to insert as `/` is typed, in three families. */
export function SlashMenu({ blocks, active, onActive, onPick, at, className }: SlashMenuProps) {
  const t = useSharedMessages().ui.editor;
  const current = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    current.current?.scrollIntoView?.({ block: 'nearest' });
  });

  return (
    <div
      data-surface
      data-screen
      style={
        at && ({ '--menu-x': `${at.left}px`, '--menu-y': `${at.top}px` } as React.CSSProperties)
      }
      className={cn(
        'max-h-103 w-70 max-w-full overflow-y-auto rounded-box bg-white p-2 text-body shadow-float [scrollbar-width:thin]',
        at &&
          'absolute top-[var(--menu-y)] left-[var(--menu-x)] z-local-9 phone:fixed phone:top-auto phone:right-2 phone:bottom-2 phone:left-2 phone:z-menu phone:w-auto',
        className,
      )}
    >
      {blocks.length === 0 ? (
        <p role="status" className="px-3 py-2 text-grey">
          {t.noBlock}
        </p>
      ) : (
        <div role="listbox" aria-label={t.insert}>
          {blocks.map((block, index) => {
            const Drawing = block.icon;
            return (
              <React.Fragment key={block.id}>
                {block.family !== blocks[index - 1]?.family && (
                  <div
                    role="presentation"
                    className="px-3 pt-3 pb-1 text-grey text-small first:pt-1"
                  >
                    {t.families[block.family]}
                  </div>
                )}
                {/* biome-ignore lint/a11y/useFocusableInteractive: chosen from the text, which keeps the focus. */}
                {/* biome-ignore lint/a11y/useKeyWithClickEvents: the text's arrow keys and Enter choose it. */}
                <div
                  ref={index === active ? current : undefined}
                  role="option"
                  aria-selected={index === active}
                  onPointerDown={(event) => event.preventDefault()}
                  onPointerMove={() => index !== active && onActive?.(index)}
                  onClick={() => onPick(block)}
                  className="flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-inner pr-4 pl-3 aria-selected:bg-veil phone:min-h-14"
                >
                  <Drawing aria-hidden className="size-5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{block.label}</span>
                  {block.typed && <small className="text-grey text-small">{block.typed}</small>}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}
