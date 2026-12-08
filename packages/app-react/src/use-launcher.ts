import { appBasePath } from '@ismou-workspace/app-client';
import type { LauncherEntry } from '@ismou-workspace/contracts';

/**
 * The URL of the app this page belongs to: the page's origin and the app's base path (several
 * apps may share an origin, each under its own path).
 */
const currentAppUrl = () => `${window.location.origin}${appBasePath()}`;

/** Whether the entry is the app this page belongs to: it lives at the app's URL. */
export function isCurrentAppEntry(entry: LauncherEntry, appUrl = currentAppUrl()): boolean {
  return entry.kind === 'app' && entry.url.replace(/\/+$/, '') === appUrl;
}
