import { cn } from '../lib/cn.ts';

export interface WordmarkProps {
  /** The height of its type, in pixels, or any CSS length. */
  size?: number | string;
  /** White, on a photo; ink otherwise. Never on a pastel. */
  onPhoto?: boolean;
  className?: string;
}

/** The word "ismou": five round letters, very tight. */
export function Wordmark({ size = 28, onPhoto = false, className }: WordmarkProps) {
  return (
    <b
      translate="no"
      style={{ fontSize: size }}
      className={cn(
        'block w-fit font-bold leading-[0.8] tracking-wordmark',
        onPhoto ? 'text-white' : 'text-ink',
        className,
      )}
    >
      ismou
    </b>
  );
}
