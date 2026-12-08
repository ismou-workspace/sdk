import type { Visibility } from '@ismou-workspace/app-client';

/** Whether the page is shown: its tab in front, its window not minimized. */
export function documentVisibility(page: Document): Visibility {
  return {
    visible: () => page.visibilityState !== 'hidden',
    subscribe(onChange) {
      page.addEventListener('visibilitychange', onChange);
      return () => page.removeEventListener('visibilitychange', onChange);
    },
  };
}
