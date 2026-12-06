import { cva, type VariantProps } from 'class-variance-authority';
import { useState } from 'react';
import { cn } from '../lib/cn.ts';

const appLogoVariants = cva('flex shrink-0 select-none items-center justify-center', {
  variants: {
    size: {
      /** Inside a sentence of small text. */
      inline: 'size-3.5 rounded-mark text-xs',
      /** Inline with text: a log row, a menu item. */
      xs: 'size-5 rounded-mark text-xs',
      /** A row of a list. */
      md: 'size-11 rounded-mark text-lg',
      /** A review header. */
      lg: 'size-14 rounded-mark text-2xl',
    },
  },
  defaultVariants: { size: 'md' },
});

export interface AppLogoProps extends VariantProps<typeof appLogoVariants> {
  /** Where the app serves its icon; without one (an app not running yet), its initial shows. */
  src?: string | null;
  /** The app's name: its initial stands in when the icon can't be loaded. */
  name: string;
  className?: string;
}

/** An enrolled app's own icon, or a quiet tile with its initial when the app can't serve it. */
export function AppLogo({ src, name, size, className }: AppLogoProps) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        draggable={false}
        onError={() => setFailed(true)}
        data-slot="app-logo"
        className={cn(appLogoVariants({ size }), className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      data-slot="app-logo"
      className={cn(
        appLogoVariants({ size }),
        'bg-muted font-semibold text-secondary-foreground tracking-tight',
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}
