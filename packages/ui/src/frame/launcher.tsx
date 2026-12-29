import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretUpDownIcon, SquaresFourIcon } from '@phosphor-icons/react';
import { DropdownMenu as Dropdown } from 'radix-ui';
import * as React from 'react';
import { Button } from '../act/button.tsx';
import type { AppIconId } from '../brand/app-icons.ts';
import { cn } from '../lib/cn.ts';
import { usePortalContainer } from '../lib/portal.ts';
import { AppIcon } from '../show/app-icon.tsx';

/** An app as its icon: one of the platform's, or the file it serves. */
export type LauncherIcon = { app: AppIconId; src?: never } | { src: string; app?: never };

export type LauncherApp = {
  id: string;
  name: string;
  href: string;
  /** Behind "Show more": an app people seldom open. Shown at once when it is the current one. */
  more?: boolean;
} & LauncherIcon;

export interface LauncherProps {
  /** Where one is: its name and icon are on the button from the first paint. */
  current?: { id: string; name: string } & LauncherIcon;
  /** Every app, in order: Artemis first, Settings last. Fills in when the core answers. */
  apps: readonly LauncherApp[];
  /** The platform's version: the footer says "Ismou 1.0, up to date". Left out: no footer line. */
  version?: string;
  /** A choice taken by the app's router: the link isn't followed. */
  onSelect?: (app: LauncherApp) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

const iconOf = (app: LauncherIcon) => (app.app !== undefined ? { app: app.app } : { src: app.src });

/**
 * The bar's left button (icon, name, two chevrons), which opens the apps just above it. On a phone
 * the name goes and the chevrons stay.
 */
export function Launcher({
  current,
  apps,
  version,
  onSelect,
  open,
  onOpenChange,
  className,
}: LauncherProps) {
  const t = useSharedMessages().ui.launcher;
  const container = usePortalContainer();
  const [all, setAll] = React.useState(false);
  const behindMore = apps.some((app) => app.more);
  const shown = all ? apps : apps.filter((app) => !app.more || app.id === current?.id);
  return (
    <Dropdown.Root {...(open !== undefined && { open })} {...(onOpenChange && { onOpenChange })}>
      <Dropdown.Trigger asChild>
        <button
          type="button"
          aria-label={current ? t.current(current.name) : t.choose}
          className={cn(
            'flex h-11 shrink-0 items-center gap-2 rounded-full bg-mist pr-3 font-medium tracking-snug transition-colors duration-quick hoverable:bg-mist-deep aria-expanded:bg-mist-deep phone:gap-1 phone:pr-2',
            className,
          )}
        >
          {current ? (
            <AppIcon {...iconOf(current)} size={44} className="rounded-full" />
          ) : (
            <span className="grid size-11 place-items-center">
              <SquaresFourIcon aria-hidden className="size-5" />
            </span>
          )}
          <span className="phone:hidden">{current?.name ?? t.apps}</span>
          <CaretUpDownIcon aria-hidden weight="bold" className="-ml-1 size-3.5 phone:ml-0" />
        </button>
      </Dropdown.Trigger>
      <Dropdown.Portal container={container}>
        <Dropdown.Content
          data-screen
          data-surface
          side="top"
          align="start"
          alignOffset={-6}
          sideOffset={18}
          collisionPadding={8}
          className="z-menu max-h-[var(--radix-dropdown-menu-content-available-height)] w-[min(680px,calc(100vw-32px))] animate-rise overflow-y-auto rounded-box bg-white p-2 shadow-float phone:w-[calc(100vw-16px)]"
        >
          <div className="grid grid-cols-8 gap-1 px-3 pt-4 pb-2 phone:grid-cols-4">
            {shown.map((app) => (
              <Dropdown.Item key={app.id} asChild>
                <a
                  href={app.href}
                  aria-current={app.id === current?.id ? 'page' : undefined}
                  onClick={(event) => {
                    if (!onSelect || event.metaKey || event.ctrlKey) return;
                    event.preventDefault();
                    onSelect(app);
                  }}
                  className="group/app grid cursor-pointer justify-items-center gap-2 rounded-image py-1 text-center text-grey text-small outline-none data-highlighted:text-ink aria-[current=page]:font-medium aria-[current=page]:text-ink"
                >
                  <AppIcon
                    {...iconOf(app)}
                    className="transition-transform duration-quick group-data-highlighted/app:scale-[1.06]"
                  />
                  <span className="max-w-full truncate">{app.name}</span>
                </a>
              </Dropdown.Item>
            ))}
          </div>
          {(behindMore || version) && (
            <div className="flex items-center justify-between px-7 pt-1 pb-5">
              {behindMore ? (
                <Button
                  size="small"
                  variant="mist"
                  aria-expanded={all}
                  onClick={() => setAll(!all)}
                >
                  {all ? t.less : t.more}
                </Button>
              ) : (
                <span />
              )}
              {version && <p className="text-grey text-small">{t.version(version)}</p>}
            </div>
          )}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
