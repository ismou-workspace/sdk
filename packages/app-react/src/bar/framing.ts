/**
 * Whether a page can frame the core's bar page: they share an origin, or both live on the core's
 * host or its subdomains, over the same scheme. Then they are one site, and the core's session
 * cookie reaches its frame; otherwise the browser withholds it, and the bar is a link.
 */
export function canFrameCorePage(barUrl: string, pageUrl: string, coreUrl: string): boolean {
  let bar: URL;
  let page: URL;
  let core: URL;
  try {
    bar = new URL(barUrl);
    page = new URL(pageUrl);
    core = new URL(coreUrl);
  } catch {
    return false;
  }
  if (bar.origin === page.origin) return true;
  if (bar.protocol !== page.protocol) return false;
  const onCoreSite = (host: string) => host === core.hostname || host.endsWith(`.${core.hostname}`);
  return onCoreSite(bar.hostname) && onCoreSite(page.hostname);
}
