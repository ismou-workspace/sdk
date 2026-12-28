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
