import { useEffect } from 'react';

/**
 * Shows `href` as the browser tab's icon while mounted (an interface's brand, the kind of a
 * document open in an editor); the page's own icon comes back after.
 */
export function useFavicon(href: string) {
  useEffect(() => {
    const favicon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    if (!favicon) return;
    const previous = favicon.getAttribute('href');
    favicon.setAttribute('href', href);
    return () => {
      if (previous === null) favicon.removeAttribute('href');
      else favicon.setAttribute('href', previous);
    };
  }, [href]);
}
