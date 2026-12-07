/**
 * Whether a page can frame the assistant's embed: they share an origin, or both live on the
 * core's host or its subdomains, over the same scheme. Then they are one site, and the session
 * cookie of the assistant reaches its frame; otherwise the browser withholds it, and the
 * assistant opens in a new tab instead.
 */
export function canFrameAssistant(embedUrl: string, pageUrl: string, coreUrl: string): boolean {
  let embed: URL;
  let page: URL;
  let core: URL;
  try {
    embed = new URL(embedUrl);
    page = new URL(pageUrl);
    core = new URL(coreUrl);
  } catch {
    return false;
  }
  if (embed.origin === page.origin) return true;
  if (embed.protocol !== page.protocol) return false;
  const onCoreSite = (host: string) => host === core.hostname || host.endsWith(`.${core.hostname}`);
  return onCoreSite(embed.hostname) && onCoreSite(page.hostname);
}
