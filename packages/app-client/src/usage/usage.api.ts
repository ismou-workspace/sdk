import { CORE_API_PATHS, type UsageSummary, UsageSummarySchema } from '@ismou-workspace/contracts';
import { useQuery } from '@tanstack/react-query';
import { relayed } from '../entities/entities.api.ts';
import { fetchJson } from '../http/fetch-json.ts';

export const USAGE_QUERY_KEY = ['usage'] as const;

export function fetchUsageSummary(signal?: AbortSignal) {
  return fetchJson(relayed(CORE_API_PATHS.usageSummary), UsageSummarySchema, { signal });
}

/** How full the server's disk is, once asked (an account menu opening). */
export function useUsageSummary({ enabled }: { enabled: boolean }): UsageSummary | undefined {
  return useQuery({
    queryKey: USAGE_QUERY_KEY,
    queryFn: ({ signal }) => fetchUsageSummary(signal),
    enabled,
  }).data;
}
