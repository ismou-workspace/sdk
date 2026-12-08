import { fetchJson } from '@ismou-workspace/app-client';
import { APP_PROTOCOL_PATHS, SignOutResponseSchema } from '@ismou-workspace/contracts';

/** Ends the app session: the answer says where the browser goes next. */
export function signOut() {
  return fetchJson(APP_PROTOCOL_PATHS.signOut, SignOutResponseSchema, { method: 'POST' });
}
