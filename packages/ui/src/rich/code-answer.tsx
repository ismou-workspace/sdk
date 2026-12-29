import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { CopyButton } from '../input/copy-button.tsx';
import { cn } from '../lib/cn.ts';

/** The highlighter and the grammars it needs load the first time a block asks for them. */
function useColoured(code: string, language: string | undefined) {
  const [coloured, setColoured] = React.useState<{ code: string; html: string }>();
  React.useEffect(() => {
    if (!language) return;
    let cancelled = false;
    import('./highlighter.ts')
      .then(({ highlightCode }) => highlightCode(code, language))
      .then((html) => {
        if (!cancelled && html !== undefined) setColoured({ code, html });
      })
      // Uncoloured code reads fine: a grammar that fails to load changes nothing else.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [code, language]);
  return coloured?.code === code ? coloured.html : undefined;
}

/** Code: its language at the top left, a button to copy. It slides, it never wraps. */
export function CodeAnswer({
  code,
  language,
  flat = false,
  className,
}: {
  code: string;
  language?: string | undefined;
  /** Inside a bubble: no card of its own. */
  flat?: boolean;
  className?: string;
}) {
  const t = useSharedMessages().common;
  const html = useColoured(code, language);
  return (
    <div
      {...(!flat && { 'data-surface': '' })}
      className={cn('relative min-w-0', !flat && 'rounded-box bg-white shadow-rest', className)}
    >
      <p className="min-h-11 truncate pt-4 pr-14 pl-5 text-grey text-small first-letter:uppercase">
        {language}
      </p>
      <CopyButton
        value={code}
        label={t.copy}
        size="small"
        variant="white"
        className="absolute top-3 right-3 shadow-rest"
      />
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: what slides is reached by the keyboard.
        tabIndex={0}
        className={cn(
          'overflow-x-auto font-mono text-code',
          flat ? 'px-0 pb-0' : 'rounded-box px-5 pb-5',
        )}
      >
        {html === undefined ? (
          <code>{code}</code>
        ) : (
          // The highlighter's own output: escaped spans of colour, nothing from the code runs.
          <code dangerouslySetInnerHTML={{ __html: html }} />
        )}
      </pre>
    </div>
  );
}
