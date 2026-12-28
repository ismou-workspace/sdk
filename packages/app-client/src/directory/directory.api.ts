import {
  CORE_API_PATHS,
  DirectoryAccountListSchema,
  formatDirectoryQuery,
} from '@ismou-workspace/contracts';
import { relayed } from '../entities/entities.api.ts';
import { fetchJson } from '../http/fetch-json.ts';

/** The root of the directory's queries: accounts change with their profiles. */
export const DIRECTORY_QUERY_KEY = ['directory'] as const;

const directoryPath = relayed(CORE_API_PATHS.directory);

/** Accounts matching a name or an email, from the core's directory through the app's relay. */
export function searchDirectory(search: string, signal?: AbortSignal) {
  return fetchJson(
    `${directoryPath}?${formatDirectoryQuery({ search })}`,
    DirectoryAccountListSchema,
    {
      signal,
    },
  );
}

/** Whom to propose before anything is typed. */
export function fetchDirectorySuggestions(signal?: AbortSignal) {
  return fetchJson(relayed(CORE_API_PATHS.directorySuggestions), DirectoryAccountListSchema, {
    signal,
  });
}

/** The accounts of these ids still on the platform (deleted ones are simply missing). */
export function lookupDirectory(ids: readonly string[], signal?: AbortSignal) {
  return fetchJson(
    `${directoryPath}?${formatDirectoryQuery({ ids: [...ids] })}`,
    DirectoryAccountListSchema,
    { signal },
  );
}
