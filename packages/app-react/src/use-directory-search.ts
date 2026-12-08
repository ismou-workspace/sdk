import { useQuery } from '@tanstack/react-query';
import { useDebounce } from 'use-debounce';
import { DIRECTORY_QUERY_KEY, searchDirectory } from './directory.api.ts';

const DIRECTORY_SEARCH_DEBOUNCE_MS = 250;

/** Accounts matching `search`, once typing settles; idle while the search is blank. */
export function useDirectorySearch(search: string) {
  const [settled] = useDebounce(search.trim(), DIRECTORY_SEARCH_DEBOUNCE_MS);
  const query = useQuery({
    queryKey: [...DIRECTORY_QUERY_KEY, { search: settled }],
    queryFn: ({ signal }) => searchDirectory(settled, signal),
    enabled: settled.length > 0,
  });
  // While typing, the results of the previous text would be misleading: none are shown.
  const current = settled === search.trim();
  return {
    accounts: current ? query.data?.accounts : undefined,
    error: current ? query.error : null,
  };
}
