import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Button } from '../components/button.tsx';
import { CodeBlock } from '../components/code.tsx';
import { cn } from '../lib/cn.ts';
import { useCopy } from '../lib/use-copy.ts';

export interface HighlightedCodeProps {
  /** The source, shown as it is. */
  code: string;
  /** Its language (`ts`, `python`, `sh`…): names the block and colours it, when known. */
  language?: string;
  /**
   * Colours the code. Leave it off while the code is still arriving: the highlighter runs
   * once, on the whole of it.
   */
  highlight?: boolean;
  className?: string;
}

/**
 * The highlighted lines of `code`, as markup of coloured spans: the highlighter and the
 * grammars it needs load on first use, so the page never waits for them.
 */
function useHighlightedMarkup(code: string, language: string | undefined, enabled: boolean) {
  const [markup, setMarkup] = React.useState<{ code: string; html: string }>();

  React.useEffect(() => {
    if (!enabled || !language) return;
    let cancelled = false;
    import('./highlighter.ts')
      .then(({ highlightCode }) => highlightCode(code, language))
      .then((html) => {
        if (!cancelled && html !== undefined) setMarkup({ code, html });
      })
      // Uncoloured code reads fine: a grammar that fails to load changes nothing else.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [code, language, enabled]);

  return markup?.code === code ? markup.html : undefined;
}

/** A block of source code: its language and a copy button above it, coloured when known. */
export function HighlightedCode({
  code,
  language,
  highlight = true,
  className,
}: HighlightedCodeProps) {
  const messages = useSharedMessages();
  const { copied, copy } = useCopy();
  const html = useHighlightedMarkup(code, language, highlight);

  return (
    <div
      data-slot="highlighted-code"
      className={cn('flex min-w-0 flex-col rounded-lg bg-muted/60', className)}
    >
      <div className="flex items-center justify-between gap-2 py-1 pr-1 pl-3 text-muted-foreground text-xs">
        <span className="truncate font-mono">{language}</span>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={copied ? messages.ui.codeBlock.copied : messages.common.copy}
          title={copied ? messages.ui.codeBlock.copied : messages.common.copy}
          onClick={() => copy(code)}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </Button>
      </div>
      <CodeBlock className="rounded-t-none bg-transparent pt-0">
        {html === undefined ? (
          <code>{code}</code>
        ) : (
          // The highlighter's own output: escaped spans of colour, nothing from the code runs.
          <code dangerouslySetInnerHTML={{ __html: html }} />
        )}
      </CodeBlock>
    </div>
  );
}
