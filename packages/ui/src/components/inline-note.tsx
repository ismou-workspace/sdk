import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';

export interface InlineNoteProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** A small icon before the text (`<InfoIcon />`). */
  icon?: React.ReactNode;
  /** One short sentence. */
  children: React.ReactNode;
  /** Lets people dismiss it: a small close button after the text. */
  onDismiss?: () => void;
}

/**
 * A quiet note, a line of small muted text: something worth knowing that needs no action (a
 * conversation grown long costs more), which people may dismiss. Louder news is an `Alert`.
 */
export function InlineNote({ icon, children, onDismiss, className, ...props }: InlineNoteProps) {
  const t = useSharedMessages().ui.inlineNote;
  return (
    <div
      data-slot="inline-note"
      role="note"
      className={cn(
        'flex min-h-6 items-center justify-center gap-1.5 text-center text-muted-foreground text-xs leading-5 [&>svg]:size-3.5 [&>svg]:shrink-0',
        className,
      )}
      {...props}
    >
      {icon}
      <span className="min-w-0">{children}</span>
      {onDismiss && (
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={t.dismiss}
          title={t.dismiss}
          onClick={onDismiss}
          className="shrink-0 text-muted-foreground"
        >
          <XIcon className="size-3.5" />
        </Button>
      )}
    </div>
  );
}
