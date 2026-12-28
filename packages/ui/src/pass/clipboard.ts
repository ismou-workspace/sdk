/** How long a secret stays in the clipboard. */
export const SECRET_STAYS_MS = 30_000;

let clear: ReturnType<typeof setTimeout> | undefined;

/**
 * Copies a secret and empties the clipboard 30 s later, whatever happens to the screen meanwhile.
 */
export async function copySecret(value: string): Promise<void> {
  await navigator.clipboard.writeText(value);
  clearTimeout(clear);
  clear = setTimeout(() => {
    // Refused while the page isn't the one in front: there is nothing more to do then.
    navigator.clipboard.writeText('').catch(() => undefined);
  }, SECRET_STAYS_MS);
}
