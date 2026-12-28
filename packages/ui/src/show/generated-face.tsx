import type { Tint } from '@ismou-workspace/contracts';
import { faceSvg } from '../brand/face.ts';
import { cn } from '../lib/cn.ts';

export interface GeneratedFaceProps {
  /** The account's face seed, or else the person's name. */
  seed: string;
  /** The ground's tint; the pills stay the seed's. */
  tint?: Tint;
  /** In pixels; 28 is the smallest it reads at. */
  size?: number;
  /** What a screen reader calls it; nothing when the name is written beside it. */
  label?: string;
  className?: string;
}

/** A face of pills drawn from a name: the same for the same person, everywhere. No eyes. */
export function GeneratedFace({
  seed,
  tint,
  size = 44,
  label = '',
  className,
}: GeneratedFaceProps) {
  const svg = faceSvg(seed.trim().normalize('NFC'), tint ? { tint } : {});
  return (
    <img
      data-free-corners
      src={`data:image/svg+xml,${encodeURIComponent(svg)}`}
      alt={label}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={cn('shrink-0 rounded-full', className)}
    />
  );
}
