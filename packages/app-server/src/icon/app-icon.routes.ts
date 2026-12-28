import { APP_PROTOCOL_PATHS } from '@ismou-workspace/contracts';
import { createSvgImageRoutes } from '@ismou-workspace/server-kit';

export interface AppIconRoutesOptions {
  /** SVG document; `undefined` when the app has no icon. */
  icon: string | undefined;
}

/**
 * The app's icon, at the path every app shares (`APP_PROTOCOL_PATHS.icon`): browsers of every
 * account load it (the app switcher, Admin), and ask again before each use, so a release's new
 * icon shows at once.
 */
export function createAppIconRoutes({ icon }: AppIconRoutesOptions) {
  return createSvgImageRoutes({
    path: APP_PROTOCOL_PATHS.icon,
    find: () => icon,
    notFound: 'This app has no icon.',
  });
}
