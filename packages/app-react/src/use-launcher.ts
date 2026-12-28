import { type LauncherEntry, originOf } from '@ismou-workspace/contracts';
import { navigateToUrl } from '@ismou-workspace/web-kit';

/** The URL of the app this page belongs to: each app has its own origin. */
const currentAppUrl = () => window.location.origin;

/** Whether the entry is the app this page belongs to: it lives at the app's URL. */
export function isCurrentAppEntry(entry: LauncherEntry, appUrl = currentAppUrl()): boolean {
  return entry.kind === 'app' && originOf(entry.url) === appUrl;
}

/** Goes to an entry of the launcher: this app's own home by its router, the rest by the browser. */
export function launchEntry(entry: LauncherEntry, navigate: (path: string) => void): void {
  if (isCurrentAppEntry(entry)) navigate('/');
  else navigateToUrl(entry.url);
}
