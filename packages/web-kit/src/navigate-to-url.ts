/**
 * Full page navigation, for destinations the client-side router doesn't own:
 * server routes (OIDC interactions, platform sign-in) and other apps.
 */
export function navigateToUrl(url: string): void {
  window.location.assign(url);
}
