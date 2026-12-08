import {
  APP_PROTOCOL_PATHS,
  AppSessionStateSchema,
  SignOutResponseSchema,
} from '@ismou-workspace/contracts';
import { fetchJson } from '@ismou-workspace/web-kit';

/** The query of the app session: the account, its permissions and preferences. */
export const APP_SESSION_QUERY_KEY = ['app-session'] as const;

export function fetchAppSessionState(signal?: AbortSignal) {
  return fetchJson(APP_PROTOCOL_PATHS.session, AppSessionStateSchema, { signal });
}

export function signOut() {
  return fetchJson(APP_PROTOCOL_PATHS.signOut, SignOutResponseSchema, { method: 'POST' });
}
