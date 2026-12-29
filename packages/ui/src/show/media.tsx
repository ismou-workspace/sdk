import type { Tint } from '@ismou-workspace/contracts';
import type { Icon } from '@phosphor-icons/react';
import type * as React from 'react';
import type { Kind } from '../brand/kind-icons.ts';
import { cn } from '../lib/cn.ts';
import { platformIcon } from '../lib/platform-icons.ts';
import { AppIcon } from './app-icon.tsx';
import { Avatar } from './avatar.tsx';
import { KindIcon } from './kind-icon.tsx';
import { RowThumbnail } from './row-thumbnail.tsx';

/** What stands at the start of a line: an icon, a picture, a kind of file, an app or a person. */
export type MediaProps =
  /** A Phosphor icon, or the name of one of the platform's; on a pastel when `tint` says. */
  | { icon: Icon | string; tint?: Tint }
  | { image: string; round?: boolean; film?: boolean }
  /** A document: the top of its first page, drawn small on its tint; its kind when there is none. */
  | { kind: Kind; page: React.ReactNode }
  | { kind: Kind }
  /** The URL of the app's icon. */
  | { app: string }
  | { person: { name: string; photo?: string; seed?: string; thing?: Tint } };

/** 44 in a row of two lines, 40 in one line, 32 in a compact row, 24 in a menu. */
export type MediaSize = 24 | 32 | 40 | 44;

/** A document's page and a film's still are drawn at 44, as a row of a list shows them. */
export function Media({
  size = 44,
  className,
  ...media
}: MediaProps & { size?: MediaSize; className?: string }) {
  const shared = className === undefined ? {} : { className };
  if ('page' in media) {
    return <RowThumbnail kind={media.kind} page={media.page} {...shared} />;
  }
  if ('image' in media && media.film) {
    return <RowThumbnail kind="video" src={media.image} {...shared} />;
  }
  if ('kind' in media) {
    return <KindIcon kind={media.kind} size={size === 32 ? 40 : size} {...shared} />;
  }
  if ('app' in media) return <AppIcon src={media.app} size={size} {...shared} />;
  if ('person' in media) return <Avatar {...media.person} size={size} {...shared} />;
  const corners = size === 24 ? 'rounded-chip' : 'rounded-image';
  if ('image' in media) {
    return (
      <img
        data-free-corners
        src={media.image}
        alt=""
        style={{ width: size, height: size }}
        className={cn('shrink-0 object-cover', media.round ? 'rounded-full' : corners, className)}
      />
    );
  }
  const Drawing = typeof media.icon === 'string' ? platformIcon(media.icon) : media.icon;
  return (
    <span
      data-free-corners
      data-tint={media.tint}
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        'grid shrink-0 place-items-center text-ink',
        media.tint ? 'bg-tint-soft' : 'bg-mist-deep',
        corners,
        className,
      )}
    >
      <Drawing className="size-5" />
    </span>
  );
}
