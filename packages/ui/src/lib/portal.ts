import * as React from 'react';

/**
 * Where what floats is drawn: the dialog it opens from, which is in the browser's top layer, else
 * the page's body.
 */
export const PortalContext = React.createContext<HTMLElement | null>(null);

export function usePortalContainer(): HTMLElement | undefined {
  return React.useContext(PortalContext) ?? undefined;
}
