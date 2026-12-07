import type { PaletteColor } from '../brand/app-brands.ts';
import { cn } from '../lib/cn.ts';

const FILLED: Readonly<Record<PaletteColor, string>> = {
  blue: 'bg-blue',
  cyan: 'bg-cyan',
  green: 'bg-green',
  violet: 'bg-violet',
  pink: 'bg-pink',
  yellow: 'bg-yellow',
  orange: 'bg-orange',
  red: 'bg-red',
};

const HOLLOW: Readonly<Record<PaletteColor, string>> = {
  blue: 'ring-blue',
  cyan: 'ring-cyan',
  green: 'ring-green',
  violet: 'ring-violet',
  pink: 'ring-pink',
  yellow: 'ring-yellow',
  orange: 'ring-orange',
  red: 'ring-red',
};

export interface ColorDotProps {
  color: PaletteColor;
  /** Only its outline: something of that colour, switched off (a hidden calendar). */
  hollow?: boolean;
  className?: string;
}

/** A small disc of a palette colour: the colour of a calendar, a label, a category. */
export function ColorDot({ color, hollow = false, className }: ColorDotProps) {
  return (
    <span
      aria-hidden
      data-slot="color-dot"
      className={cn(
        'inline-block size-2.5 shrink-0 rounded-full',
        hollow ? cn('ring-2 ring-inset', HOLLOW[color]) : FILLED[color],
        className,
      )}
    />
  );
}

/** The palette colours, in the order pickers show them. */
export const PALETTE_COLORS: readonly PaletteColor[] = [
  'blue',
  'cyan',
  'green',
  'violet',
  'pink',
  'yellow',
  'orange',
  'red',
];
