import * as React from 'react';

/** Matches Tailwind's `md` breakpoint, where the sidebar is docked. */
const DOCKED_QUERY = '(min-width: 48rem)';

function subscribeDocked(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(DOCKED_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function isDocked(): boolean {
  return typeof window.matchMedia !== 'function' || window.matchMedia(DOCKED_QUERY).matches;
}

/**
 * Whether the screen is at least `md` wide: the sidebar is docked, the assistant floats in a
 * panel. The layout itself is CSS; this only chooses what to mount (an icon passed in may be
 * live, the search listens to its shortcut, a frame must not be mounted twice).
 */
export function useDocked(): boolean {
  return React.useSyncExternalStore(subscribeDocked, isDocked, () => true);
}
