import type { Tint } from '@ismou-workspace/contracts';
import { FolderOpenIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import type { RowPick } from '../act/row-selection.ts';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import type { AvatarProps } from '../show/avatar.tsx';
import { AvatarStack } from '../show/avatar-stack.tsx';
import { Tiled, type TileExtras, TileOpen } from './tile.tsx';
import { TileTools } from './wall.tsx';

/** One of the things a folder shows: a picture, or a document's paper on its tint. */
export type FolderPreview = { id: string } & (
  | { image: string }
  | { paper: React.ReactNode; tint: Tint }
);

export interface FolderProps extends TileExtras {
  /** Beside the name: where it lives. */
  mark?: React.ReactNode;
  name: string;
  /** What it holds, in words: "4 photos, 1 document". */
  detail: string;
  /** Three at most are shown, the first large. */
  previews?: readonly FolderPreview[];
  /** Who it is shared with. */
  people?: Pick<AvatarProps, 'name' | 'photo' | 'seed'>[];
  onOpen: () => void;
  selection?: RowPick;
  actions?: MenuItem[];
  aimed?: boolean;
}

/** A box showing what it holds, which tells it apart from a photo. */
export function Folder({
  name,
  detail,
  previews = [],
  people,
  onOpen,
  selection,
  actions,
  aimed = false,
  href,
  tile,
  drag,
  drop,
  mark,
}: FolderProps) {
  const shown = previews.slice(0, 3);
  return (
    <Tiled actions={actions} selection={selection} tile={tile} drag={drag} drop={drop}>
      <li
        aria-current={selection?.picked || undefined}
        className={cn(
          'group/tile relative min-w-0 max-w-[460px] rounded-box bg-white shadow-rest transition-[background-color,box-shadow,scale] duration-quick hoverable:bg-mist',
          selection?.picked && 'shadow-picked',
          aimed && 'scale-[1.02] shadow-picked',
        )}
        data-surface
      >
        <TileOpen
          href={href}
          onOpen={onOpen}
          selection={selection}
          className="flex w-full flex-col rounded-box p-2 text-left"
        >
          {shown.length === 0 ? (
            <span
              data-free-corners
              className="grid h-[190px] place-items-center rounded-inner [border:1.5px_dashed_var(--color-dashed)] text-grey phone:h-32"
            >
              <FolderOpenIcon aria-hidden className="size-7" />
            </span>
          ) : (
            <span
              className={cn(
                'grid h-[190px] grid-rows-2 gap-2 overflow-hidden rounded-inner phone:h-32 phone:gap-1',
                shown.length === 1
                  ? 'grid-cols-1'
                  : shown.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-[2fr_1fr]',
                '*:min-h-0 *:min-w-0 *:rounded-inner *:first:row-span-2',
                shown.length === 2 && '*:row-span-2',
              )}
            >
              {shown.map((preview) =>
                'image' in preview ? (
                  <img
                    key={preview.id}
                    src={preview.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                ) : (
                  <span
                    key={preview.id}
                    data-tint={preview.tint}
                    className="flex flex-col overflow-hidden bg-tint-soft [&>*]:px-2 [&>*]:pt-2"
                  >
                    {preview.paper}
                  </span>
                ),
              )}
            </span>
          )}
          <span className="flex items-center gap-3 px-3 pt-3 pb-2 phone:px-2 phone:pt-2.5 phone:pb-1.5">
            <span className="min-w-0 flex-1">
              <b className="block truncate font-medium text-reading leading-6 phone:text-body">
                {name}
              </b>
              <small className="block truncate text-grey text-small">{detail}</small>
            </span>
            {mark}
            {people && people.length > 0 && (
              <AvatarStack people={people} size={28} className="phone:hidden" />
            )}
          </span>
        </TileOpen>
        <TileTools
          name={name}
          selection={selection}
          actions={actions}
          className="inset-x-3 top-3"
        />
      </li>
    </Tiled>
  );
}

/** Folders side by side, 260 wide at least, two a row on a phone. */
export function FolderGrid({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      className={cn(
        'grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4 phone:grid-cols-2 phone:gap-2',
        className,
      )}
      {...props}
    />
  );
}
