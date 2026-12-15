import * as React from 'react';

/** Whether the docked sidebar is folded into a rail of icons: what it holds draws only its icon. */
export const SidebarCollapsedContext = React.createContext(false);

/**
 * Whether the sidebar is folded into its rail: the search, the navigation items and the account
 * show only their icon (their name stays their accessible name and their tooltip).
 */
export function useSidebarCollapsed(): boolean {
  return React.useContext(SidebarCollapsedContext);
}

/**
 * How `AppFrame` draws the app's `MainAction`: labelled across the sidebar, or its icon alone
 * (the collapsed rail, the bar of narrow screens).
 */
export type MainActionPlacement = 'sidebar' | 'icon';

export const MainActionPlacementContext = React.createContext<MainActionPlacement>('sidebar');
