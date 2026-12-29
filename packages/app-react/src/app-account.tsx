import { useAppSession, useLauncher, useUsageSummary } from '@ismou-workspace/app-client';
import { CORE_PROTOCOL_PATHS, coreSettingsUrl } from '@ismou-workspace/contracts';
import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import { Account } from '@ismou-workspace/ui';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import { useContext, useState } from 'react';
import { ShortcutsContext } from './shortcuts/shortcut-context.ts';
import { isCurrentAppEntry } from './use-launcher.ts';
import { useSignOut } from './use-sign-out.ts';

const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

/** The core's own session (its `CORE_SETTINGS_APP_ID`): its settings are the ones it shows. */
const CORE_APP_ID = 'core';

/** A size as the menu writes it: "12 GB", "12 Go". */
function formatBytes(size: number, locale: string): string {
  const step = size < 1 ? 0 : Math.min(Math.floor(Math.log10(size) / 3), UNITS.length - 1);
  return (size / 1000 ** step).toLocaleString(locale, {
    style: 'unit',
    unit: UNITS[step],
    maximumFractionDigits: 1,
  });
}

/**
 * The account's photo, top right of an app's page (`AppPage`'s `account`): the app's settings,
 * all of them, the sources, the administration, the shortcuts, signing out and the storage.
 */
export function AppAccount() {
  const { account, appId, coreUrl } = useAppSession();
  const launcher = useLauncher();
  const signOut = useSignOut();
  const locale = useLocale();
  const t = useSharedMessages().platform.account;
  const [open, setOpen] = useState(false);
  const shortcuts = useContext(ShortcutsContext);
  const usage = useUsageSummary({ enabled: open });

  const entry = launcher.data?.entries.find((candidate) => isCurrentAppEntry(candidate));
  const goToCore = (path: string) => navigateToUrl(new URL(path, coreUrl).href);
  // A phone has no keyboard to shorten anything with.
  const keyboard = !window.matchMedia?.('(hover: none)').matches;

  const openAppSettings = () => {
    const url = new URL(coreSettingsUrl(coreUrl, { place: 'apps', appId }));
    url.searchParams.set('from', appId);
    navigateToUrl(url.href);
  };

  return (
    <Account
      open={open}
      onOpenChange={setOpen}
      person={{
        name: account.name,
        email: account.email,
        ...(account.avatar.kind === 'file'
          ? { photo: account.avatar.url }
          : { seed: account.avatar.seed }),
      }}
      {...(entry?.hasSettings &&
        appId !== CORE_APP_ID && {
          appSettings: { app: entry.name, onSelect: openAppSettings },
        })}
      onSettings={() => goToCore(CORE_PROTOCOL_PATHS.settingsPage)}
      onSources={() => goToCore(CORE_PROTOCOL_PATHS.sourcesPage)}
      {...(launcher.data?.administers && {
        onPeople: () => goToCore(CORE_PROTOCOL_PATHS.adminPage),
      })}
      {...(keyboard && shortcuts && { onShortcuts: shortcuts.open })}
      onSignOut={() => signOut.mutate()}
      {...(usage?.totalBytes && {
        storage: {
          used: Math.min(100, Math.round((usage.usedBytes / usage.totalBytes) * 100)),
          text: t.usage(
            formatBytes(usage.usedBytes, locale),
            formatBytes(usage.totalBytes, locale),
          ),
        },
      })}
    />
  );
}
