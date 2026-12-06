import { AppSwitcher, type AppSwitcherEntry } from '@ismou-workspace/ui';
import { isCurrentAppEntry, useLauncher } from './use-launcher.ts';

/**
 * The topbar's app switcher of an app (next to `AppAccountMenu`): what the account can open on
 * the platform, this app marked as current. Hidden until the core answers.
 */
export function AppLauncher() {
  const launcher = useLauncher();
  if (!launcher.data?.entries.length) return null;

  const apps = launcher.data.entries.map(
    (entry): AppSwitcherEntry => ({
      id: entry.id,
      name: entry.name,
      href: entry.url,
      icon: <img src={entry.iconUrl} alt="" className="size-12" />,
      current: isCurrentAppEntry(entry),
      more: entry.more,
    }),
  );
  return <AppSwitcher apps={apps} />;
}
