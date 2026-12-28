import * as React from 'react';

/** How long "Copied" shows after a copy. */
const COPIED_FEEDBACK_MS = 2000;

/**
 * Copies text to the clipboard, and says so for a moment: `copied` stays true for two seconds
 * after each copy, for a check mark or a "Copied" label.
 */
export function useCopy(): { copied: boolean; copy: (text: string) => Promise<void> } {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = React.useCallback(async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }, []);

  return { copied, copy };
}
