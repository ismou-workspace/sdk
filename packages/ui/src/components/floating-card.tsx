import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';

export interface FloatingCardProps extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** A short line above the content, muted: what the card is about. */
  title?: React.ReactNode;
  /** Beside the title, before the close button: icon buttons (a new conversation). */
  actions?: React.ReactNode;
  /** A close button in its corner: the person dismisses it. None: it stays until it is done. */
  onClose?: () => void;
  /** The close button's name: "Close" by default. */
  closeLabel?: string;
}

/**
 * A card floating over the page, above what it comes from (an assistant's answer over its
 * composer): a deeper shadow than the panels it covers, its content scrolling past a few
 * paragraphs, closable when `onClose` is given.
 */
export function FloatingCard({
  title,
  actions,
  onClose,
  closeLabel,
  className,
  children,
  ...props
}: FloatingCardProps) {
  const t = useSharedMessages();
  const close = closeLabel ?? t.common.close;
  return (
    <section
      data-slot="floating-card"
      className={cn(
        'fade-in-0 slide-in-from-bottom-1 flex min-h-0 animate-in flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-lg duration-150',
        className,
      )}
      {...props}
    >
      {(title || actions || onClose) && (
        <header className="flex shrink-0 items-center gap-1 pt-2 pr-2 pl-4">
          <div className="min-w-0 flex-1 truncate text-muted-foreground text-xs">{title}</div>
          {actions}
          {onClose && (
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={close}
              title={close}
              onClick={onClose}
              className="text-muted-foreground"
            >
              <XIcon />
            </Button>
          )}
        </header>
      )}
      <div
        data-slot="floating-card-body"
        className={cn(
          'max-h-96 overflow-y-auto px-4 pb-4',
          !(title || actions || onClose) && 'pt-4',
        )}
      >
        {children}
      </div>
    </section>
  );
}
