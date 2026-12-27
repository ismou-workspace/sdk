import { APP_PROTOCOL_PATHS, CORE_RELAYED_PATHS } from '@ismou-workspace/contracts';
import { type AppTransport, sameOriginTransport } from './app-transport.ts';

/**
 * A path an app reaches through its relay, as the core serves it itself. Only those: the core
 * has paths of its own under the same prefix (`/api/core/update`).
 */
function corePathOf(path: string): string {
  if (!path.startsWith(`${APP_PROTOCOL_PATHS.coreRelay}/`)) return path;
  const own = `/api${path.slice(APP_PROTOCOL_PATHS.coreRelay.length)}`;
  const relayed = CORE_RELAYED_PATHS.some(
    (prefix) => own === prefix || own.startsWith(`${prefix}/`) || own.startsWith(`${prefix}?`),
  );
  return relayed ? own : path;
}

/**
 * The transport of the core's own web client, for the components apps use (entities, live
 * updates, the launcher): it has no relay, its server answers the core's paths itself.
 */
export const coreTransport: AppTransport = {
  url: (path) => sameOriginTransport.url(corePathOf(path)),
  fetch: (path, init) => sameOriginTransport.fetch(corePathOf(path), init),
  upload: (path, form, request) => sameOriginTransport.upload(corePathOf(path), form, request),
};
