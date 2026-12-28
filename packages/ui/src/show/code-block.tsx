import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CopyButton } from '../input/copy-button.tsx';
import { cn } from '../lib/cn.ts';

/** Code to copy, in the system's only other font. It slides, it never wraps. */
export function CodeBlock({ code, className }: { code: string; className?: string }) {
  const t = useSharedMessages().common;
  return (
    <div className={cn('relative min-w-0 rounded-box bg-mist', className)}>
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: what slides is reached by the keyboard.
        tabIndex={0}
        className="min-h-14 overflow-x-auto rounded-box py-4 pr-14 pl-5 font-mono text-code"
      >
        <code>{code}</code>
      </pre>
      <CopyButton
        value={code}
        label={t.copy}
        size="small"
        variant="white"
        className="absolute top-3 right-3 shadow-rest"
      />
    </div>
  );
}
