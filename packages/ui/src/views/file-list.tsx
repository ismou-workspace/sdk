import { useSharedMessages } from '@ismou-workspace/translations/react';
import { DotsThreeIcon } from '@phosphor-icons/react';
import { IconButton } from '../act/icon-button.tsx';
import { Menu } from '../act/menu.tsx';
import type { RowPick } from '../act/row-selection.ts';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import { PickCircle } from '../show/list.tsx';
import { Media, type MediaProps } from '../show/media.tsx';
import { LONG_LIST, Tiled, type TileExtras, TileOpen, unseen } from './tile.tsx';

export interface FileEntry extends TileExtras {
  /** After the place: where it lives. */
  mark?: React.ReactNode;
  id: string;
  name: string;
  /** Where it is, when it changed and how heavy it is, as written. */
  place: string;
  day: string;
  size: string;
  media: MediaProps;
  onOpen: () => void;
  selection?: RowPick;
  actions?: MenuItem[];
}

/** The wall for who prefers to read: picture, name, place, day and size, in that order. */
export function FileList({
  files,
  label,
  className,
}: {
  files: readonly FileEntry[];
  label?: string;
  className?: string;
}) {
  const t = useSharedMessages().common;
  return (
    <ul aria-label={label} className={cn('grid gap-1', className)}>
      {files.map(
        ({
          id,
          name,
          place,
          day,
          size,
          media,
          onOpen,
          selection,
          actions,
          href,
          tile,
          drag,
          drop,
          mark,
        }) => (
          <Tiled
            key={id}
            actions={actions}
            selection={selection}
            tile={tile}
            drag={drag}
            drop={drop}
          >
            <li
              aria-current={selection?.picked || undefined}
              className={cn(
                'group/file relative grid min-h-14 grid-cols-[44px_minmax(0,1fr)_150px_90px_80px_44px] items-center gap-3 rounded-inner p-2 transition-[background-color] duration-quick hoverable:bg-veil phone:grid-cols-[44px_minmax(0,1fr)_44px]',
                selection?.picked && 'bg-tint-soft hoverable:bg-tint-soft',
                files.length > LONG_LIST && unseen,
              )}
            >
              <span className="relative z-local-1 size-11">
                <Media {...media} size={44} />
                {selection && (
                  <PickCircle
                    checked={selection.picked}
                    label={t.select(name)}
                    onClick={(event) => selection.onPick({ range: event.shiftKey })}
                    className={cn(
                      'absolute inset-0',
                      !selection.picked &&
                        !selection.choosing &&
                        'opacity-0 focus-visible:opacity-100 group-hover/file:opacity-100 [@media(hover:none)]:pointer-events-none',
                    )}
                  />
                )}
              </span>
              <TileOpen
                href={href}
                onOpen={onOpen}
                selection={selection}
                className="flex min-h-11 min-w-0 flex-col justify-center text-left after:absolute after:inset-0 after:rounded-inner"
              >
                <b className="block truncate font-medium">{name}</b>
                <small className="hidden truncate text-grey text-small phone:block">
                  {[place, size].filter(Boolean).join(', ')}
                </small>
              </TileOpen>
              <span className="flex items-center gap-1 truncate text-grey text-small phone:hidden">
                <span className="truncate">{place}</span>
                {mark}
              </span>
              <span className="truncate text-grey text-small phone:hidden">{day}</span>
              <span className="text-right text-grey text-small tabular-nums phone:hidden">
                {size}
              </span>
              {actions && (
                <span className="relative z-local-1">
                  <Menu
                    items={actions}
                    align="end"
                    trigger={
                      <IconButton icon={DotsThreeIcon} label={t.actionsFor(name)} weight="bold" />
                    }
                  />
                </span>
              )}
            </li>
          </Tiled>
        ),
      )}
    </ul>
  );
}
