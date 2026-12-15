import { useSharedMessages } from '@ismou-workspace/translations/react';
import { SignOutIcon, UserCircleIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { useSidebarCollapsed } from '../layout/app-frame-context.ts';
import { cn } from '../lib/cn.ts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './dropdown-menu.tsx';
import { EntityAvatar } from './entity-avatar.tsx';

export interface AccountMenuProps {
  /** Seed of the generated avatar (`avatar.seed`); ignored when `avatarUrl` is set. */
  avatarSeed: string;
  /** The uploaded picture, when the account has one. */
  avatarUrl?: string;
  name: string;
  email: string;
  onSignOut: () => void;
  signingOut?: boolean;
  /**
   * Adds a "Manage account" item: pass an empty link element (an `<a href>` to the core's
   * account page, or the router's `<Link>` inside the core); it receives the item's content.
   */
  manageAccountLink?: React.ReactElement<{ children?: React.ReactNode }>;
}

/**
 * The signed-in account, as the last line of the sidebar (`AppFrame`'s `account`): its avatar,
 * name and email, opening its menu above it.
 */
export function AccountMenu({
  avatarSeed,
  avatarUrl,
  name,
  email,
  onSignOut,
  signingOut = false,
  manageAccountLink,
}: AccountMenuProps) {
  const t = useSharedMessages().ui.accountMenu;
  const descriptionId = React.useId();
  const collapsed = useSidebarCollapsed();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot="account-menu-trigger"
        aria-describedby={descriptionId}
        aria-label={collapsed ? name : undefined}
        title={collapsed ? name : undefined}
        className={cn(
          'flex h-12 w-full min-w-0 items-center gap-2.5 rounded-full px-2 text-left outline-none transition-colors hover:bg-panel/60 focus-ring data-[state=open]:bg-panel/60',
          // The collapsed sidebar's rail: the avatar alone, in the rail's 40px square.
          collapsed && 'mx-auto size-10 justify-center p-0',
        )}
      >
        <EntityAvatar name={avatarSeed} imageUrl={avatarUrl} size={32} />
        {!collapsed && (
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium text-foreground text-sm">{name}</span>
            <span className="truncate text-muted-foreground text-xs">{email}</span>
          </span>
        )}
        <span id={descriptionId} hidden>
          {t.label}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        aria-label={t.label}
        side="top"
        align="start"
        sideOffset={6}
        className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
      >
        {manageAccountLink && (
          <DropdownMenuItem asChild>
            {React.cloneElement(manageAccountLink, {
              children: (
                <>
                  <UserCircleIcon />
                  {t.manageAccount}
                </>
              ),
            })}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem disabled={signingOut} onSelect={onSignOut}>
          <SignOutIcon />
          {t.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
