import { useLauncher } from '@ismou-workspace/app-client';
import type { AppSwitcherEntry } from '@ismou-workspace/ui';
import { isCurrentAppEntry } from './use-launcher.ts';

/**
 * The apps of an app's switcher (`AppFrame`'s `apps`): what the account can open on the
 * platform, this app marked as current. None until the core answers, and none when it can't
 * be reached: the app's name is then a link home.
 */
export function useLauncherApps(): AppSwitcherEntry[] | undefined {
  const launcher = useLauncher();
  if (!launcher.data?.entries.length) return undefined;
  return launcher.data.entries.map(
    (entry): AppSwitcherEntry => ({
      id: entry.id,
      name: entry.name,
      href: entry.url,
      icon: <img src={entry.iconUrl} alt="" className="size-12" />,
      current: isCurrentAppEntry(entry),
      more: entry.more,
    }),
  );
}
