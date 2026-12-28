import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { Menu } from '../act/menu.tsx';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';

export interface ArtemisNameProps {
  /** What concerns her: search, memory, settings. */
  items: MenuItem[];
  /** While she works, what she does: `Reads “Vaccination book”`. */
  doing?: string | undefined;
  className?: string;
}

/** Her name under her feet, and while she works, what she does: no dots dance in the thread. */
export function ArtemisName({ items, doing, className }: ArtemisNameProps) {
  const t = useSharedMessages().ui.artemis;
  return (
    <Menu
      items={items}
      align="center"
      trigger={
        <button
          type="button"
          className={cn(
            'relative grid min-h-8 max-w-full justify-items-center rounded-small bg-white px-3 font-medium text-small shadow-float transition-[padding] duration-move ease-move after:absolute after:inset-x-0 after:-inset-y-1.5',
            doing && 'py-1.5',
            className,
          )}
        >
          <span className={cn('flex items-center gap-1', !doing && 'leading-8')}>
            {t.name}
            <CaretDownIcon aria-hidden weight="bold" className="size-3" />
          </span>
          <span role="status" className="max-w-60 truncate font-normal text-grey">
            {doing}
          </span>
        </button>
      }
    />
  );
}
