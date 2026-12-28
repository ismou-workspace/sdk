/** Query parameter carrying the path to come back to after a redirect-based flow. */
export const RETURN_TO_PARAM = 'return_to';

const PLACEHOLDER_ORIGIN = 'http://return-path.invalid';

/**
 * Keeps only same-origin relative paths, preventing open redirects.
 * Returns `fallback` for absolute URLs, protocol-relative URLs or garbage.
 */
export function sanitizeReturnPath(value: string | null | undefined, fallback = '/'): string {
  if (!value?.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback;
  }
  try {
    const url = new URL(value, PLACEHOLDER_ORIGIN);
    if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
