import { type Kind, kindIconSvg } from '../brand/kind-icons.ts';
import { cn } from '../lib/cn.ts';

export interface KindIconProps {
  kind: Kind;
  /** 40 in a row, 24 under a document, 44 in a row of two lines. */
  size?: 24 | 40 | 44;
  /** What a screen reader calls it; nothing when the kind is said beside it. */
  label?: string;
  className?: string;
}

/** A kind of file: pills on a pastel, without letters. */
export function KindIcon({ kind, size = 40, label, className }: KindIconProps) {
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role comes with the label.
    <span
      data-free-corners
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size }}
      className={cn(
        'block shrink-0 overflow-hidden *:size-full',
        size === 24 ? 'rounded-chip' : 'rounded-image',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: kindIconSvg(kind, size) }}
    />
  );
}
