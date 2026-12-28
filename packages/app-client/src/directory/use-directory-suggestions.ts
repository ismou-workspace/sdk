import type { Account } from '@ismou-workspace/contracts';
import { useQuery } from '@tanstack/react-query';
import { useHasPermission } from '../session/use-app-session.ts';
import { DIRECTORY_QUERY_KEY, fetchDirectorySuggestions } from './directory.api.ts';

const NONE: readonly Account[] = [];

/** Whom to propose before anything is typed: none while loading, or without `directory:read`. */
export function useDirectorySuggestions({ enabled = true } = {}): readonly Account[] {
  const canRead = useHasPermission('directory:read');
  const query = useQuery({
    queryKey: [...DIRECTORY_QUERY_KEY, 'suggestions'],
    queryFn: ({ signal }) => fetchDirectorySuggestions(signal),
    enabled: enabled && canRead,
  });
  return query.data?.accounts ?? NONE;
}
