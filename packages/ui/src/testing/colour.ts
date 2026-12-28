/** Colours as the browser computes them, and how far apart two are. */

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };

let canvas: CanvasRenderingContext2D | null | undefined;

/** Any CSS colour, read back from a pixel: `rgb()`, `oklab()`, `color()` alike. */
export function parseColour(css: string): Rgba {
  canvas ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!canvas) throw new Error('The audits need a browser.');
  canvas.clearRect(0, 0, 1, 1);
  canvas.fillStyle = 'rgba(0,0,0,0)';
  canvas.fillStyle = css;
  canvas.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = canvas.getImageData(0, 0, 1, 1).data;
  return { r, g, b, a: a / 255 };
}

/** `top` laid over an opaque `bottom`. */
export function over(top: Rgba, bottom: Rgba): Rgba {
  const mix = (a: number, b: number) => a * top.a + b * (1 - top.a);
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a: 1 };
}

function luminance({ r, g, b }: Rgba): number {
  const [x, y, z] = [r, g, b].map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

/** WCAG's ratio, from 1 to 21. */
export function contrast(a: Rgba, b: Rgba): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** The colours a gradient goes through. */
export function gradientColours(image: string): Rgba[] {
  return (image.match(/(?:rgba?|oklab|oklch|color)\([^()]*\)/g) ?? []).map(parseColour);
}

/**
 * The colours that can lie behind an element's writing: one, or a gradient's ends. Nothing when a
 * picture is behind, which nothing can judge.
 */
export function backgrounds(element: Element): Rgba[] | undefined {
  const layers: Rgba[][] = [];
  for (let at: Element | null = element; at; at = at.parentElement) {
    const style = getComputedStyle(at);
    if (style.backgroundImage.includes('url(')) return undefined;
    const gradient = gradientColours(style.backgroundImage);
    const flat = parseColour(style.backgroundColor);
    if (gradient.length > 0) layers.push(gradient.map((stop) => over(stop, over(flat, WHITE))));
    else if (flat.a > 0) layers.push([flat]);
    if (layers.at(-1)?.every((colour) => colour.a === 1)) break;
  }
  return layers.reduceRight(
    (below, layer) => below.flatMap((under) => layer.map((top) => over(top, under))),
    [WHITE],
  );
}
