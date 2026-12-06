import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretDownIcon, DotsNineIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './dropdown-menu.tsx';

export interface AppSwitcherEntry {
  id: string;
  name: string;
  /** Where the app lives (its web client's URL). */
  href: string;
  /** The app's icon, e.g. `<ContactsAppIcon size="lg" />`. */
  icon: React.ReactNode;
  /** The app being used: marked as the current page. */
  current?: boolean;
  /** Seldom opened (an editor other apps send people to, Admin): under "Show more". */
  more?: boolean;
}

export interface AppSwitcherProps {
  apps: readonly AppSwitcherEntry[];
  /** Accessible name of the trigger and of the menu (not displayed). Defaults to "Apps". */
  label?: string;
}

function AppTile({ app }: { app: AppSwitcherEntry }) {
  return (
    <DropdownMenuItem asChild>
      <a
        href={app.href}
        aria-current={app.current ? 'page' : undefined}
        // A menu item laid out as a tile: the menu's radius and focus tint, the current app
        // marked like the sidebar's current page.
        className="flex-col gap-2 p-3 text-center aria-[current=page]:bg-primary-soft aria-[current=page]:font-medium"
      >
        <span aria-hidden className="flex">
          {app.icon}
        </span>
        <span className="line-clamp-2 w-full break-words text-foreground text-xs leading-tight">
          {app.name}
        </span>
      </a>
    </DropdownMenuItem>
  );
}

function AppGrid({ apps }: { apps: readonly AppSwitcherEntry[] }) {
  return (
    <div data-slot="app-switcher-grid" className="grid grid-cols-3 gap-1">
      {apps.map((app) => (
        <AppTile key={app.id} app={app} />
      ))}
    </div>
  );
}

/**
 * The topbar's app launcher, placed next to the account avatar: a dots button opening a grid of
 * the apps (icon above name), each a link. The apps seldom opened (`more`) wait under a centred
 * "Show more" at its foot, open from the start when the current app is one of them. A menu: arrow
 * keys move between apps and "Show more", Enter opens one.
 */
export function AppSwitcher({ apps, label: labelProp }: AppSwitcherProps) {
  const t = useSharedMessages();
  const label = labelProp ?? t.ui.appSwitcher.label;
  const main = apps.filter((app) => !app.more);
  const more = apps.filter((app) => app.more);
  const [expanded, setExpanded] = React.useState(false);
  const showMore = expanded || more.some((app) => app.current);
  return (
    <DropdownMenu onOpenChange={(open) => open || setExpanded(false)}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={label}
          className="data-[state=open]:bg-accent"
        >
          <DotsNineIcon weight="bold" className="size-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={label} align="end" sideOffset={8} className="w-80">
        <div className="flex flex-col gap-1">
          <AppGrid apps={main} />
          {more.length > 0 && (
            <>
              <DropdownMenuItem
                data-slot="app-switcher-more"
                aria-expanded={showMore}
                // Showing more keeps the menu open.
                onSelect={(event) => {
                  event.preventDefault();
                  setExpanded(!showMore);
                }}
                className="gap-1 self-center rounded-full px-3 py-1 text-muted-foreground text-xs"
              >
                {showMore ? t.ui.appSwitcher.showLess : t.ui.appSwitcher.showMore}
                <CaretDownIcon className={cn('transition-transform', showMore && 'rotate-180')} />
              </DropdownMenuItem>
              {showMore && <AppGrid apps={more} />}
            </>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
