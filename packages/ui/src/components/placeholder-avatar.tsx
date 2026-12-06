import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface PlaceholderAvatarProps {
  /** Diameter in CSS pixels, like `EntityAvatar`'s. */
  size?: number;
  /** `circle` stands for a person, `square` for an app. */
  shape?: 'circle' | 'square';
  /** A small icon inside, e.g. a "prohibited" mark. */
  icon?: React.ReactNode;
  className?: string;
}

/** Where an avatar or an app icon would be, for something that no longer exists. */
export function PlaceholderAvatar({
  size = 32,
  shape = 'circle',
  icon,
  className,
}: PlaceholderAvatarProps) {
  return (
    <span
      aria-hidden
      data-slot="placeholder-avatar"
      style={{ width: size, height: size }}
      className={cn(
        'flex shrink-0 items-center justify-center border border-dashed text-muted-foreground [&_svg]:size-3',
        shape === 'circle' ? 'rounded-full' : 'rounded-mark',
        className,
      )}
    >
      {icon}
    </span>
  );
}
