import type * as React from 'react';
import { cn } from '../lib/cn.ts';

/** The look of a link, for what acts like one. */
export const linkStyles =
  'rounded-image font-medium underline decoration-[1.5px] underline-offset-4';

/** Always underlined: a coloured word without its line is no link. */
export function Link({ className, ...props }: React.ComponentProps<'a'>) {
  return <a className={cn(linkStyles, className)} {...props} />;
}
