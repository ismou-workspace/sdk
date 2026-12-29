import { AccountPreferencesSchema, CORE_API_PATHS } from '@ismou-workspace/contracts';
import { relayed } from '../entities/entities.api.ts';
import { fetchJson } from '../http/fetch-json.ts';

export function updateDisplayPreferences(patch: Record<string, never>) {
  return fetchJson(relayed(CORE_API_PATHS.displayPreferences), AccountPreferencesSchema, {
    method: 'PATCH',
    body: patch,
  });
}
