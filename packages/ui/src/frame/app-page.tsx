import type { Tint } from '@ismou-workspace/contracts';
import type * as React from 'react';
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
  children: React.ReactNode;
  className?: string;
}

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
  children,
  className,
}: AppPageProps) {
  return (
    <div data-screen className={cn('relative h-dvh overflow-hidden bg-white', className)}>
      <main
        data-page
        data-tint={tint}
        className={cn('h-full overflow-auto px-7 pb-37 phone:px-4', !plain && 'light-page')}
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
      {bar}
    </div>
  );
}
