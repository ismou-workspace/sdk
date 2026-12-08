import { type Account, DIRECTORY_MAX_IDS } from '@ismou-workspace/contracts';
import { useQuery } from '@tanstack/react-query';
import { useHasPermission } from '../session/use-app-session.ts';
import { DIRECTORY_QUERY_KEY, lookupDirectory } from './directory.api.ts';

/**
 * The accounts of these ids, by id (who owns or added something). Ids of deleted accounts stay
 * missing; nothing is fetched without `directory:read`.
 */
export function useDirectoryAccounts(ids: readonly string[]): ReadonlyMap<string, Account> {
  const canRead = useHasPermission('directory:read');
  const sorted = [...new Set(ids)].sort().slice(0, DIRECTORY_MAX_IDS);
  const query = useQuery({
    queryKey: [...DIRECTORY_QUERY_KEY, { ids: sorted }],
    queryFn: ({ signal }) => lookupDirectory(sorted, signal),
    enabled: canRead && sorted.length > 0,
    // Names change rarely: one lookup per screen is enough.
    staleTime: 5 * 60 * 1000,
  });
  return new Map(query.data?.accounts.map((account) => [account.id, account]));
}
