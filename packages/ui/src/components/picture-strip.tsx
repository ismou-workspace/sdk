import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowSquareOutIcon, ImageIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Skeleton } from './skeleton.tsx';
import { ViewerAction, ViewerDialog, ViewerImage } from './viewer-dialog.tsx';

/** The shapes of a strip's tiles: square (faces, things), photo, wide (places, scenes). */
export const PICTURE_SHAPES = ['1:1', '5:4', '16:9'] as const;

export type PictureShape = (typeof PICTURE_SHAPES)[number];

/** Each shape's tile, and how wide it is beside the others at a tile 160 px high. */
const SHAPES: Record<PictureShape, { className: string; width: number }> = {
  '1:1': { className: 'aspect-square', width: 160 },
  '5:4': { className: 'aspect-5/4', width: 200 },
  '16:9': { className: 'aspect-video', width: (160 * 16) / 9 },
};

/** Square tiles always come four to a row, wide enough to show what they hold. */
const SQUARE_COLUMNS = 4;

/** The strip's gap (`gap-2`), in pixels. */
const GAP = 8;

const COLUMNS = [
  'grid-cols-1',
  'grid-cols-2',
  'grid-cols-3',
  'grid-cols-4',
  'grid-cols-5',
  'grid-cols-6',
  'grid-cols-7',
  'grid-cols-8',
  'grid-cols-9',
  'grid-cols-10',
  'grid-cols-11',
  'grid-cols-12',
] as const;

/** How many tiles a strip this wide shows: four squares, else as many as fit, one at least. */
function columnsFor(width: number, shape: PictureShape): number {
  if (shape === '1:1') return SQUARE_COLUMNS;
  const fit = Math.floor((width + GAP) / (SHAPES[shape].width + GAP));
  return Math.min(COLUMNS.length, Math.max(1, fit));
}

/** The element's width, followed as it changes. */
function useWidth<Element extends HTMLElement>() {
  const ref = React.useRef<Element>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.getBoundingClientRect().width);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** The site a page is on, as people read it (`en.wikipedia.org`). */
function siteOf(pageUrl: string | undefined): string | undefined {
  if (!pageUrl) return undefined;
  try {
    return new URL(pageUrl).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
}

export interface StripPicture {
  /** Unique among the strip's pictures. */
  id: string;
  /** The picture, as the viewer shows it. */
  src: string;
  /** A lighter copy for its tile; `src` without it. */
  thumbnailSrc?: string;
  /** What it shows (its page's title): the viewer's title. */
  title: string;
  /** The page it comes from, which the viewer opens. */
  pageUrl?: string;
}

export interface PictureStripProps {
  pictures: readonly StripPicture[];
  /** The tiles' shape. */
  shape?: PictureShape;
  /** Read by screen readers, e.g. "Pictures of Mont Saint-Michel". */
  label: string;
  className?: string;
}

/** A tile's picture; a quiet mark when it can't be loaded. */
function StripImage({ src }: { src: string }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) {
    return (
      <span className="flex size-full items-center justify-center text-muted-foreground">
        <ImageIcon aria-hidden className="size-6" />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
      className="size-full object-cover transition-transform group-hover/picture:scale-105 motion-reduce:transition-none"
    />
  );
}

/**
 * Pictures in one row across the width, of one shape: as many as fit (four squares), the last a
 * "+N" when some are left out. A picture opens in the viewer, whose arrows go through all of
 * them, and which opens its page.
 */
export function PictureStrip({ pictures, shape = '1:1', label, className }: PictureStripProps) {
  const t = useSharedMessages().ui.pictureStrip;
  const [ref, width] = useWidth<HTMLUListElement>();
  const columns = columnsFor(width, shape);
  const shown = pictures.slice(0, columns);
  const rest = pictures.length - shown.length;
  const [opened, setOpened] = React.useState<number>();
  const picture = opened === undefined ? undefined : pictures[opened];

  return (
    <>
      <ul
        ref={ref}
        aria-label={label}
        data-slot="picture-strip"
        className={cn('grid gap-2', COLUMNS[columns - 1], className)}
      >
        {shown.map((item, index) => {
          const more = index === shown.length - 1 ? rest : 0;
          return (
            <li key={item.id} className="flex">
              <button
                type="button"
                aria-label={more > 0 ? `${item.title}, ${t.more(more)}` : item.title}
                onClick={() => setOpened(index)}
                className={cn(
                  'group/picture relative w-full overflow-hidden rounded-xl bg-panel outline-none focus-ring',
                  SHAPES[shape].className,
                )}
              >
                <StripImage src={item.thumbnailSrc ?? item.src} />
                {more > 0 && (
                  <span
                    aria-hidden
                    className="absolute right-2 bottom-2 rounded-full bg-foreground/70 px-2.5 py-0.5 font-semibold text-background text-sm shadow-md backdrop-blur-sm"
                  >
                    +{more}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {picture && opened !== undefined && (
        <ViewerDialog
          open
          onOpenChange={(open) => {
            if (!open) setOpened(undefined);
          }}
          title={picture.title}
          description={siteOf(picture.pageUrl)}
          actions={
            picture.pageUrl && (
              <ViewerAction asChild label={t.openPage}>
                <a href={picture.pageUrl} target="_blank" rel="noopener noreferrer">
                  <ArrowSquareOutIcon />
                </a>
              </ViewerAction>
            )
          }
          onPrevious={opened > 0 ? () => setOpened(opened - 1) : undefined}
          onNext={opened < pictures.length - 1 ? () => setOpened(opened + 1) : undefined}
        >
          <ViewerImage src={picture.src} alt={picture.title} />
        </ViewerDialog>
      )}
    </>
  );
}

export interface PictureStripSkeletonProps {
  /** How many pictures are coming: the strip shows as many tiles as it will. */
  count: number;
  shape?: PictureShape;
  /** Read by screen readers, e.g. "Loading pictures". */
  label: string;
}

/** A picture strip while its pictures load. */
export function PictureStripSkeleton({ count, shape = '1:1', label }: PictureStripSkeletonProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const columns = columnsFor(width, shape);
  return (
    <div
      ref={ref}
      role="status"
      aria-label={label}
      data-slot="picture-strip"
      className={cn('grid gap-2', COLUMNS[columns - 1])}
    >
      {Array.from({ length: Math.min(count, columns) }, (_, index) => `picture-${index}`).map(
        (key) => (
          <Skeleton key={key} aria-hidden className={cn('rounded-xl', SHAPES[shape].className)} />
        ),
      )}
    </div>
  );
}
