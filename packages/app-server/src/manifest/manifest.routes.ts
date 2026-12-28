import { APP_PROTOCOL_PATHS, type AppManifest } from '@ismou-workspace/contracts';
import { Hono } from 'hono';

export interface ManifestRoutesOptions {
  /** The app's complete manifest (see `createPlatform`). */
  manifest: () => Promise<AppManifest>;
}

/** The manifest at its conventional path: the core compares it with the one pasted to enroll. */
export function createManifestRoutes({ manifest }: ManifestRoutesOptions) {
  return new Hono().get(APP_PROTOCOL_PATHS.manifest, async (context) => {
    context.header('Cache-Control', 'no-store');
    return context.json((await manifest()) satisfies AppManifest);
  });
}
