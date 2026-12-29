import type { Tint } from '@ismou-workspace/contracts';
import * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface AppPageProps {
  /** The app's tint; the document's by default (`ismouPage`). */
  tint?: Tint | 'pink' | 'none';
  /** White, without light: where one talks with Artemis. */
  plain?: boolean;
  /** The app's places: `Words`, at the top. */
  words?: React.ReactNode;
  /** In place of the words, inside a thing: a `PageHead`. */
  head?: React.ReactNode;
  /** At the right of the words: what filters and displays. */
  tools?: React.ReactNode;
  /** The `Account`, last at the top right. A `PageHead` takes its own. */
  account?: React.ReactNode;
  /** The bar's zone. */
  bar?: React.ReactNode;
  /**
   * Over the page, and never scrolled: what stays on top of a thread (Artemis's head). The layer
   * takes no pointer; a control in it sets `pointer-events-auto`. Its children are placed in it.
   */
  float?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** Set once a page has been shown in this document. */
let shown = false;

/**
 * The one page frame: the tint's light falling from the top, the places or the thing's name, the
 * account's photo, one's things, and the bar at the bottom.
 */
export function AppPage({
  tint,
  plain = false,
  words,
  head,
  tools,
  account,
  bar,
  float,
  children,
  className,
}: AppPageProps) {
  // An app is entered by loading its page: that page arrives. Its places are switched, not entered.
  const [arriving] = React.useState(() => !shown);
  React.useEffect(() => {
    shown = true;
  }, []);
  return (
    <div data-screen className={cn('relative h-dvh overflow-hidden bg-white', className)}>
      <main
        data-page
        data-tint={tint}
        className={cn(
          'h-full overflow-auto px-7 pb-37 phone:px-4',
          !plain && tint !== 'none' && 'light-page',
          arriving && 'animate-arrive',
        )}
      >
        {head ??
          ((words || tools || account) && (
            <header
              data-on-light
              className="flex items-start gap-4 py-7 phone:gap-2 phone:pt-4 phone:pb-5"
            >
              {words}
              <div className="ml-auto flex h-13 shrink-0 items-center gap-2 phone:h-11">
                {tools}
                {account}
              </div>
            </header>
          ))}
        {children}
      </main>
      {float && <div className="pointer-events-none absolute inset-0 z-local-5">{float}</div>}
      {bar}
    </div>
  );
}
