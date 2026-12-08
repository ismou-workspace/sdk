import { CORE_API_PATHS, LauncherSchema } from '@ismou-workspace/contracts';
import { fetchJson } from '@ismou-workspace/web-kit';
import { relayed } from './entities/entities.api.ts';

/** What the signed-in account can open, from the core through the app's relay. */
export function fetchLauncher(signal?: AbortSignal) {
  return fetchJson(relayed(CORE_API_PATHS.launcher), LauncherSchema, { signal });
}

/** The query of the launcher: what the account can open. */
export const LAUNCHER_QUERY_KEY = ['launcher'] as const;
