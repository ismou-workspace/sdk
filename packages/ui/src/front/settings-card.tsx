import type { StatusTone, Tint } from '@ismou-workspace/contracts';
import type { Icon } from '@phosphor-icons/react';
import type * as React from 'react';
import type { AppIconId } from '../brand/app-icons.ts';
import { cn } from '../lib/cn.ts';
import { AppIcon } from '../show/app-icon.tsx';
import { Badge } from '../show/badge.tsx';

export type SettingsCardProps = {
  /** What it leads to: an app's name, or a place's. */
  name: string;
  /** What matters about it now, in one line: its state, not what it is for. */
  state: string;
  tint: Tint | 'pink';
  /** What needs a look, said in a word. */
  badge?: { label: string; tone: Extract<StatusTone, 'success' | 'warning' | 'danger'> };
} & (
  | { app: AppIconId; src?: never; icon?: never; scene?: never }
  | { src: string; app?: never; icon?: never; scene?: never }
  /** For what is no app: a drawing on the light. */
  | { icon: Icon; app?: never; src?: never; scene?: never }
  /** Its own drawing in the 136 px light instead of one picture: a stack of avatars, a figure. */
  | { scene: React.ReactNode; app?: never; src?: never; icon?: never }
) &
  ({ href: string; onOpen?: () => void } | { href?: never; onOpen: () => void });

/** What a card shows grows under the pointer. */
const RISE = 'transition-[scale] duration-move ease-bounce group-hover/card:scale-[1.06]';

const DOTS = { success: 'bg-mint', warning: 'bg-butter', danger: 'bg-coral' } as const;

/** An app or a place in its light, one line of state. Lay them out in a `FolderGrid`. */
export function SettingsCard({
  name,
  state,
  tint,
  badge,
  app,
  src,
  icon: Glyph,
  href,
  onOpen,
  scene,
}: SettingsCardProps) {
  const content = (
    <>
      <span
        data-tint={tint}
        className="light-scene grid h-34 place-items-center overflow-hidden rounded-inner phone:h-26"
      >
        {scene !== undefined ? (
          scene
        ) : Glyph ? (
          <Glyph aria-hidden className={cn('size-11', RISE)} />
        ) : (
          <AppIcon {...(app ? { app } : { src: src as string })} size={72} className={RISE} />
        )}
      </span>
      <span className="flex items-center gap-3 px-3 pt-3 pb-2 phone:px-2 phone:pt-2.5 phone:pb-1.5">
        <span className="min-w-0 flex-1">
          <b className="block truncate font-medium text-reading leading-6 tracking-snug phone:text-body">
            {name}
          </b>
          <small className="block truncate text-grey text-small">{state}</small>
        </span>
        {badge && (
          <>
            <Badge tone={badge.tone} data-free-corners className="phone:hidden">
              {badge.label}
            </Badge>
            <span
              role="img"
              aria-label={badge.label}
              data-free-corners
              className={cn('size-3 shrink-0 rounded-full desk:hidden', DOTS[badge.tone])}
            />
          </>
        )}
      </span>
    </>
  );
  const body = 'flex w-full flex-col rounded-box p-2 text-left';
  return (
    <li
      data-surface
      className="group/card min-w-0 max-w-[460px] rounded-box bg-white shadow-rest transition-colors duration-quick hoverable:bg-mist"
    >
      {href !== undefined ? (
        <a href={href} onClick={onOpen} className={body}>
          {content}
        </a>
      ) : (
        <button type="button" onClick={onOpen} className={body}>
          {content}
        </button>
      )}
    </li>
  );
}
