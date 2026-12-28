import type { Tint } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ProhibitIcon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';

export type Swatch = Tint | 'white';

export interface SwatchesProps {
  value: Swatch;
  onChange: (value: Swatch) => void;
  /** A note may stay white. */
  white?: boolean;
  label?: string;
  className?: string;
}

/** As the palette runs, round the wheel. */
const ORDER: Tint[] = ['coral', 'peach', 'butter', 'mint', 'blue', 'lilac'];

const swatch =
  'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[box-shadow] duration-quick aria-pressed:[box-shadow:0_0_0_3px_white,0_0_0_5px_var(--color-ink)]';

/** The six pastels, the same everywhere. The pastel is the ground, an electric dot says which. */
export function Swatches({ value, onChange, white = false, label, className }: SwatchesProps) {
  const t = useSharedMessages().ui.swatches;
  const choices: Swatch[] = white ? ['white', ...ORDER] : ORDER;
  return (
    // biome-ignore lint/a11y/useSemanticElements: buttons that go together, not form fields.
    <div
      role="group"
      aria-label={label ?? t.label}
      className={cn('flex flex-wrap gap-2 p-1', className)}
    >
      {choices.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-label={t.names[choice]}
          aria-pressed={value === choice}
          onClick={() => onChange(choice)}
          data-free-corners
          {...(choice !== 'white' && { 'data-tint': choice })}
          className={cn(swatch, choice === 'white' ? 'bg-mist' : 'bg-tint-soft')}
        >
          {choice === 'white' ? (
            <ProhibitIcon aria-hidden className="size-5" />
          ) : (
            <span aria-hidden data-free-corners className="size-3 rounded-full bg-tint" />
          )}
        </button>
      ))}
    </div>
  );
}
