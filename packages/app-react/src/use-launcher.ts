import type { LauncherEntry } from '@ismou-workspace/contracts';
import { appBasePath } from '@ismou-workspace/web-kit';
import { useQuery } from '@tanstack/react-query';
import { fetchLauncher, LAUNCHER_QUERY_KEY } from './launcher.api.ts';

/** Apps are enrolled or revoked rarely: the launcher is refetched at most every few minutes. */
const LAUNCHER_STALE_TIME_MS = 5 * 60 * 1000;

/** The entries of the app switcher: account, administration (for admins) and enrolled apps. */
export function useLauncher() {
  return useQuery({
    queryKey: LAUNCHER_QUERY_KEY,
    queryFn: ({ signal }) => fetchLauncher(signal),
    staleTime: LAUNCHER_STALE_TIME_MS,
  });
}

/**
 * The URL of the app this page belongs to: the page's origin and the app's base path (several
 * apps may share an origin, each under its own path).
 */
const currentAppUrl = () => `${window.location.origin}${appBasePath()}`;

/** Whether the entry is the app this page belongs to: it lives at the app's URL. */
export function isCurrentAppEntry(entry: LauncherEntry, appUrl = currentAppUrl()): boolean {
  return entry.kind === 'app' && entry.url.replace(/\/+$/, '') === appUrl;
}
