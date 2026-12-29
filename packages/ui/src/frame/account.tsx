import { useSharedMessages } from '@ismou-workspace/translations/react';
import {
  GearSixIcon,
  KeyboardIcon,
  PlugsConnectedIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SlidersIcon,
} from '@phosphor-icons/react';
import { Menu } from '../act/menu.tsx';
import { Progress } from '../feedback/progress.tsx';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import { Avatar } from '../show/avatar.tsx';

export interface AccountProps {
  person: { name: string; email: string; photo?: string; seed?: string };
  /** The settings of the app one is in: the first line. */
  appSettings?: { app: string; onSelect: () => void };
  onSettings: () => void;
  onSources?: () => void;
  /** People and apps: with the right to administer. */
  onPeople?: () => void;
  /** Not on a phone. */
  onShortcuts?: () => void;
  onSignOut: () => void;
  /** How much of the storage is used, 0 to 100, and said in words. Shown here only. */
  storage?: { used: number; text: string };
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/**
 * One's photo, top right of every app: this app's settings, all of them, the sources, the
 * administration, the shortcuts, signing out and the storage are behind it.
 */
export function Account({
  person,
  appSettings,
  onSettings,
  onSources,
  onPeople,
  onShortcuts,
  onSignOut,
  storage,
  open,
  onOpenChange,
  className,
}: AccountProps) {
  const t = useSharedMessages().ui.account;
  const items: MenuItem[] = [
    ...(appSettings
      ? [
          {
            id: 'app',
            label: t.appSettings(appSettings.app),
            icon: SlidersIcon,
            onSelect: appSettings.onSelect,
          },
        ]
      : []),
    { id: 'settings', label: t.settings, icon: GearSixIcon, onSelect: onSettings },
    ...(onSources
      ? [{ id: 'sources', label: t.sources, icon: PlugsConnectedIcon, onSelect: onSources }]
      : []),
    ...(onPeople
      ? [{ id: 'people', label: t.people, icon: ShieldCheckIcon, onSelect: onPeople }]
      : []),
    ...(onShortcuts
      ? [{ id: 'shortcuts', label: t.shortcuts, icon: KeyboardIcon, onSelect: onShortcuts }]
      : []),
    'line',
    { id: 'signOut', label: t.signOut, icon: SignOutIcon, onSelect: onSignOut },
  ];
  return (
    <Menu
      align="end"
      items={items}
      className="w-75 max-w-75"
      {...(open !== undefined && { open })}
      {...(onOpenChange && { onOpenChange })}
      header={
        <>
          <div className="flex items-center gap-3 px-2 pt-2 pb-3">
            <Avatar
              name={person.name}
              {...(person.photo !== undefined && { photo: person.photo })}
              {...(person.seed !== undefined && { seed: person.seed })}
            />
            <div className="min-w-0">
              <p className="truncate font-medium">{person.name}</p>
              <p className="truncate text-grey text-small">{person.email}</p>
            </div>
          </div>
          {storage && (
            <div className="grid gap-2 px-3 pb-3">
              <Progress value={storage.used} label={t.storage} />
              <p className="text-grey text-small">{storage.text}</p>
            </div>
          )}
        </>
      }
      trigger={
        <button
          type="button"
          aria-label={t.label(person.name)}
          className={cn(
            'vt-account grid size-11 shrink-0 place-items-center rounded-full',
            className,
          )}
        >
          <Avatar
            name={person.name}
            {...(person.photo !== undefined && { photo: person.photo })}
            {...(person.seed !== undefined && { seed: person.seed })}
            size={36}
          />
        </button>
      }
    />
  );
}
