import type { Tint } from '@ismou-workspace/contracts';
import { cn } from '../lib/cn.ts';
import { GeneratedFace } from './generated-face.tsx';

export interface AvatarProps {
  name: string;
  photo?: string;
  /** The face's seed, when it isn't the name's. */
  seed?: string;
  /** A thing that is no person (a site): its initial on this pastel, instead of a face. */
  thing?: Tint;
  /** In pixels: 44 heads a row, 36 the top bar, 28 a folder. */
  size?: number;
  /** Named for screen readers; decorative by default, the name being written beside it. */
  labelled?: boolean;
  className?: string;
}

/** A person's round photo, or the face drawn from their name. Never letters. */
export function Avatar({
  name,
  photo,
  seed,
  thing,
  size = 44,
  labelled = false,
  className,
}: AvatarProps) {
  const label = labelled ? name : '';
  if (photo) {
    return (
      <img
        data-free-corners
        src={photo}
        alt={label}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={cn('shrink-0 rounded-full object-cover', className)}
      />
    );
  }
  if (thing) {
    return (
      // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role comes with the label.
      <span
        data-free-corners
        data-tint={thing}
        role={labelled ? 'img' : undefined}
        aria-label={labelled ? name : undefined}
        aria-hidden={labelled ? undefined : true}
        style={{ width: size, height: size }}
        className={cn(
          'grid shrink-0 place-items-center rounded-full bg-tint-soft font-medium text-body text-tint-ink',
          className,
        )}
      >
        {[...name.trim()][0]?.toUpperCase()}
      </span>
    );
  }
  return (
    <GeneratedFace
      seed={seed ?? name}
      size={size}
      label={label}
      {...(className !== undefined && { className })}
    />
  );
}
