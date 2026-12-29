import { PlayIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import type { Kind } from '../brand/kind-icons.ts';
import { cn } from '../lib/cn.ts';
import { KindIcon } from './kind-icon.tsx';

export interface RowThumbnailProps {
  kind: Kind;
  /** A photo's picture, or a video's still. */
  src?: string | undefined;
  /** The top of a document's page, drawn at a third. */
  page?: React.ReactNode;
  className?: string;
}

const frame = 'relative block size-11 shrink-0 overflow-hidden rounded-image';

/** What a thing of a list looks like: its picture, the top of its page, or its kind. */
export function RowThumbnail({ kind, src, page, className }: RowThumbnailProps) {
  if (src) {
    return (
      <span data-free-corners className={cn(frame, className)}>
        <img src={src} alt="" className="size-full object-cover" />
        {kind === 'video' && (
          <span
            aria-hidden
            className="absolute inset-0 grid place-items-center bg-ink/30 text-white"
          >
            <PlayIcon weight="fill" className="size-4" />
          </span>
        )}
      </span>
    );
  }
  if (page) {
    return (
      <span data-free-corners aria-hidden className={cn(frame, 'bg-tint-soft', className)}>
        {/* A page of 104 by 132, drawn at a third of its size, from 14 in the tile's corner. */}
        <span className="absolute top-3.5 left-3.5 block h-[132px] w-[104px] origin-top-left scale-[0.333] overflow-hidden bg-white p-3 text-small">
          {page}
        </span>
      </span>
    );
  }
  return <KindIcon kind={kind} size={44} {...(className !== undefined && { className })} />;
}
