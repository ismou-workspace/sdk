import { ASSISTANT_EMBED_COLOR_PARAM } from '@ismou-workspace/contracts';
import { PALETTE_COLORS, type PaletteColor } from '@ismou-workspace/ui';

/** The colour of the palette `value` names, if it names one. */
function paletteColor(value: string | null | undefined): PaletteColor | undefined {
  return PALETTE_COLORS.find((color) => color === value);
}

/**
 * The embed's URL, telling it the app's primary colour (`data-primary` on the page, blue when
 * absent): the assistant draws with the colour of the app it is in.
 */
export function assistantEmbedSrc(
  embedUrl: string,
  primary: string | undefined = document.documentElement.dataset.primary,
): string {
  const url = new URL(embedUrl, window.location.href);
  url.searchParams.set(ASSISTANT_EMBED_COLOR_PARAM, paletteColor(primary) ?? 'blue');
  return url.href;
}

/**
 * In the assistant's embed: the colour of the app framing it, from its URL; none unless it names
 * a palette colour. Set it as the page's `data-primary`.
 */
export function assistantHostColor(
  search: string = window.location.search,
): PaletteColor | undefined {
  return paletteColor(new URLSearchParams(search).get(ASSISTANT_EMBED_COLOR_PARAM));
}
