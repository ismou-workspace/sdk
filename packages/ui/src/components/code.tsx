import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { useCopy } from '../lib/use-copy.ts';
import { Button } from './button.tsx';

export interface CodeProps extends React.ComponentProps<'code'> {
  /** An identifier rather than something to read: muted, and broken anywhere to fit. */
  identifier?: boolean;
  /**
   * `body`: a value read for itself (a password, a second-factor code), at the size of the text
   * around it, broken anywhere to fit.
   */
  size?: 'small' | 'body';
}

/** A technical value inline: an action name, an id. */
export function Code({ identifier = false, size = 'small', className, ...props }: CodeProps) {
  return (
    <code
      data-slot="code"
      className={cn(
        'font-mono',
        size === 'body' ? 'break-all text-sm tracking-wide' : 'text-xs',
        identifier && 'break-all text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

/** A block of formatted data, e.g. pretty-printed JSON; scrolls sideways when too wide. */
export function CodeBlock({ className, ...props }: React.ComponentProps<'pre'>) {
  return (
    <pre
      data-slot="code-block"
      className={cn(
        'overflow-x-auto rounded-lg bg-muted/60 p-3 font-mono text-xs leading-relaxed',
        className,
      )}
      {...props}
    />
  );
}

export interface CopyableCodeBlockProps {
  /** The text shown, and copied as it is. */
  value: string;
  className?: string;
  /** Long lines wrap (prose with tags, a prompt) instead of scrolling sideways. */
  wrap?: boolean;
}

/** A block of formatted data people copy elsewhere (a manifest to paste), with its copy button. */
export function CopyableCodeBlock({ value, className, wrap = false }: CopyableCodeBlockProps) {
  const messages = useSharedMessages();
  const { copied, copy } = useCopy();

  return (
    <div data-slot="copyable-code-block" className={cn('relative', className)}>
      <CodeBlock
        className={cn('max-h-96 pr-24 text-left', wrap && 'whitespace-pre-wrap break-words')}
      >
        {value}
      </CodeBlock>
      <Button
        size="sm"
        variant="outline"
        className="absolute top-2 right-2"
        onClick={() => copy(value)}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? messages.ui.codeBlock.copied : messages.common.copy}
      </Button>
    </div>
  );
}
