import { cn } from '../lib/cn.ts';

/** The shape of what is coming. Give it the size of the thing. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-bone rounded-image bg-mist', className)} />;
}

/** Tiles of different heights, as a wall of people or files loads: the shape of the screen. */
const TILE_HEIGHTS = ['h-36', 'h-48', 'h-28', 'h-44', 'h-40', 'h-52', 'h-32', 'h-46'] as const;

/** The loading of a screen of tiles: `count` of them, in two columns on a phone, more on a desk. */
export function TileSkeleton({ count = 8, className }: { count?: number; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2 phone:grid-cols-2 phone:gap-1',
        className,
      )}
    >
      {Array.from({ length: count }, (_, index) => (
        <Skeleton
          key={index}
          className={cn('w-full rounded-box', TILE_HEIGHTS[index % TILE_HEIGHTS.length])}
        />
      ))}
    </div>
  );
}
