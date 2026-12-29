/**
 * Each app's icon, as SVG: a soft ground lit from the top, and a drawing in the app's two colours.
 * Ismou has no symbol of its own: where a square is needed for it, it is Artemis's icon. No React:
 * servers, the extension and the phone's apps draw them too.
 */
import {
  ARTEMIS_BODY_DATA_URL,
  ARTEMIS_EYES,
  ARTEMIS_OUTLINE,
  ARTEMIS_VIEW_BOX,
  artemisSvg,
} from '@ismou-workspace/mascot';
import { DRAWING_COLOURS, type PageTint, TINTS, TOKENS } from './tints.ts';

export { DRAWING_COLOURS, type PageTint, TINTS, TOKENS } from './tints.ts';

export const APP_ICON_IDS = [
  'artemis',
  'mail',
  'calendar',
  'contacts',
  'drive',
  'notes',
  'pass',
  'office',
  'google',
  'settings',
] as const;
export type AppIconId = (typeof APP_ICON_IDS)[number];

export const APP_TINTS: Readonly<Record<AppIconId, PageTint>> = {
  artemis: 'pink',
  mail: 'blue',
  calendar: 'coral',
  contacts: 'mint',
  drive: 'butter',
  notes: 'peach',
  pass: 'lilac',
  office: 'blue',
  google: 'none',
  settings: 'none',
};

/** A drawing in its two colours: `bold` shapes the thing, `soft` is what is cut into it. */
interface Drawing {
  bold(colour: string): string;
  soft?(colour: string): string;
}

/** A 256-unit Phosphor icon, at half the tile. */
const glyph = (d: string) => (colour: string) =>
  `<path transform="translate(12 12) scale(.09375)" fill="${colour}" d="${d}"/>`;

/** \`google-logo\`, bold. */
const GOOGLE_LOGO =
  'M228,128a100,100,0,1,1-22.86-63.64,12,12,0,0,1-18.51,15.28A76,76,0,1,0,203.05,140H128a12,12,0,0,1,0-24h88A12,12,0,0,1,228,128Z';
/** \`gear-six\`, regular. */
const GEAR_SIX =
  'M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm109.94-52.79a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A112.1,112.1,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.62a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21Zm-15,34.91-28.57,16.25a8,8,0,0,0-3,3c-.58,1-1.19,2.06-1.81,3.06a7.94,7.94,0,0,0-1.22,4.21l-.15,32.25a95.89,95.89,0,0,1-25.37,14.3L134,199.13a8,8,0,0,0-3.91-1h-.19c-1.21,0-2.43,0-3.64,0a8.08,8.08,0,0,0-4.1,1l-28.84,16.1A96,96,0,0,1,67.88,201l-.11-32.2a8,8,0,0,0-1.22-4.22c-.62-1-1.23-2-1.8-3.06a8.09,8.09,0,0,0-3-3.06l-28.6-16.29a90.49,90.49,0,0,1,0-28.26L61.67,97.63a8,8,0,0,0,3-3c.58-1,1.19-2.06,1.81-3.06a7.94,7.94,0,0,0,1.22-4.21l.15-32.25a95.89,95.89,0,0,1,25.37-14.3L122,56.87a8,8,0,0,0,4.1,1c1.21,0,2.43,0,3.64,0a8.08,8.08,0,0,0,4.1-1l28.84-16.1A96,96,0,0,1,188.12,55l.11,32.2a8,8,0,0,0,1.22,4.22c.62,1,1.23,2,1.8,3.06a8.09,8.09,0,0,0,3,3.06l28.6,16.29A90.49,90.49,0,0,1,222.9,142.12Z';

const DRAWINGS: Readonly<Record<Exclude<AppIconId, 'artemis'>, Drawing>> = {
  mail: {
    bold: (b) => `<rect x="9" y="13" width="30" height="22" rx="8" fill="${b}"/>`,
    soft: (s) =>
      `<path d="M15.5 20.5 24 26.5l8.5-6" fill="none" stroke="${s}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  calendar: {
    bold: (b) => `<rect x="10" y="10.5" width="28" height="27" rx="9" fill="${b}"/>`,
    soft: (s) =>
      `<rect x="15.5" y="17" width="17" height="4.2" rx="2.1" fill="${s}"/><circle cx="29.9" cy="29.5" r="2.8" fill="${s}"/>`,
  },
  contacts: {
    bold: (b) =>
      `<circle cx="24" cy="17.5" r="7" fill="${b}"/><rect x="12" y="27" width="24" height="11.5" rx="5.75" fill="${b}"/>`,
  },
  drive: {
    bold: (b) =>
      `<rect x="10" y="11" width="19" height="15" rx="6" fill="${b}" opacity=".5"/><rect x="10" y="16.5" width="28" height="20.5" rx="8" fill="${b}"/>`,
    // Its label is white, not the ground's colour.
    soft: (s) => `<rect x="25" y="28.5" width="8" height="4" rx="2" fill="${s}"/>`,
  },
  notes: {
    bold: (b) =>
      `<rect x="11" y="12" width="26" height="6.4" rx="3.2" fill="${b}"/><rect x="11" y="20.8" width="26" height="6.4" rx="3.2" fill="${b}" opacity=".5"/><rect x="11" y="29.6" width="15" height="6.4" rx="3.2" fill="${b}"/>`,
  },
  pass: {
    bold: (b) =>
      `<circle cx="17.5" cy="24" r="6.5" fill="none" stroke="${b}" stroke-width="5"/><rect x="22" y="21.5" width="18" height="5" rx="2.5" fill="${b}"/><rect x="33.5" y="21.5" width="5" height="11" rx="2.5" fill="${b}"/>`,
  },
  office: {
    bold: (b) => `<rect x="13" y="9.5" width="22" height="29" rx="7" fill="${b}"/>`,
    soft: (s) =>
      `<rect x="18" y="17" width="12" height="3.8" rx="1.9" fill="${s}"/><rect x="18" y="24.5" width="7.5" height="3.8" rx="1.9" fill="${s}"/>`,
  },
  google: { bold: glyph(GOOGLE_LOGO) },
  settings: { bold: glyph(GEAR_SIX) },
};

/** Artemis takes 78 % of the tile. */
const HER = { at: 5.28, size: 37.44 };

function artemis(body: string): string {
  return artemisSvg({ size: HER.size, body }).replace('<svg ', `<svg x="${HER.at}" y="${HER.at}" `);
}

/** The drawing alone, in its own colours, on the 48-unit tile. */
function foreground(id: AppIconId, body: string): string {
  if (id === 'artemis') return artemis(body);
  const tint = APP_TINTS[id];
  const colours =
    tint === 'none' || tint === 'pink'
      ? { bold: TOKENS.colors.ink, soft: TOKENS.colors.white }
      : DRAWING_COLOURS[tint];
  const soft = id === 'drive' ? TOKENS.colors.white : colours.soft;
  const drawing = DRAWINGS[id];
  return drawing.bold(colours.bold) + (drawing.soft?.(soft) ?? '');
}

/**
 * A drawing in one colour, its soft parts cut out of it: what is cut is transparent, not painted in
 * the ground's colour, so it shows whatever is behind the mark.
 */
function cutOut(id: AppIconId, drawing: Drawing, colour: string): string {
  if (!drawing.soft) return drawing.bold(colour);
  const cut = `ismou-${id}-cut`;
  return (
    `<mask id="${cut}" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">` +
    `<rect width="48" height="48" fill="#fff"/>${drawing.soft('#000')}</mask><g mask="url(#${cut})">${drawing.bold(colour)}</g>`
  );
}

/** The same in one black, what was soft cut out of it. */
function monochrome(id: AppIconId): string {
  const cut = `ismou-${id}-cut`;
  if (id === 'artemis') {
    const [x, y, width, height] = ARTEMIS_VIEW_BOX.split(' ');
    const eyes = ARTEMIS_EYES.rects
      .map(
        (e) => `<rect x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}" rx="${e.rx}"/>`,
      )
      .join('');
    return (
      `<svg x="${HER.at}" y="${HER.at}" width="${HER.size}" height="${HER.size}" viewBox="${ARTEMIS_VIEW_BOX}">` +
      `<mask id="${cut}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${width}" height="${height}">` +
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#fff"/><g fill="#000">${eyes}</g></mask>` +
      `<g mask="url(#${cut})"><path d="${ARTEMIS_OUTLINE.path}" transform="${ARTEMIS_OUTLINE.transform}" fill="#000"/></g></svg>`
    );
  }
  return cutOut(id, DRAWINGS[id], '#000');
}

/** The ground's gradient, its colour taking over at `full`. */
function ground(id: AppIconId): { gradient: string; fill: string } {
  const tint = APP_TINTS[id];
  // The neutral grounds and Artemis's fall straighter and fill a little later.
  const plain = tint === 'none' || tint === 'pink';
  const soft =
    tint === 'none'
      ? TOKENS.colors.mistDeep
      : tint === 'pink'
        ? TINTS.pink.soft
        : DRAWING_COLOURS[tint].soft;
  const [x1, x2, full] = plain ? ['.41', '.59', '.28'] : ['0', '.3', '.25'];
  return {
    gradient:
      `<linearGradient id="ismou-${id}" x1="${x1}" y1="0" x2="${x2}" y2="1">` +
      `<stop offset="0" stop-color="#fff"/><stop offset="${full}" stop-color="${soft}"/><stop offset="1" stop-color="${soft}"/></linearGradient>`,
    fill: `url(#ismou-${id})`,
  };
}

const svg = (box: number, size: number, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" width="${size}" height="${size}">${content}</svg>`;

const text = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

export function appIconSvg(id: AppIconId, options: { size?: number; title?: string } = {}): string {
  const { size = 48, title } = options;
  const { gradient, fill } = ground(id);
  return svg(
    48,
    size,
    `${title ? `<title>${text(title)}</title>` : ''}${gradient}<rect width="48" height="48" rx="12.96" fill="${fill}"/>${foreground(id, ARTEMIS_BODY_DATA_URL)}`,
  );
}

/**
 * The mark alone, for a browser tab: no tile, so no ground. The ink marks (the settings gear, Google)
 * take the mid grey, as ink vanishes on a dark tab. Artemis's picture is larger than the others'
 * drawings, so her box is wider.
 */
export function appFaviconSvg(id: AppIconId): string {
  const tint = APP_TINTS[id];
  const colour =
    tint === 'none' || tint === 'pink' ? TOKENS.colors.grey : DRAWING_COLOURS[tint].bold;
  const content =
    id === 'artemis' ? artemis(ARTEMIS_BODY_DATA_URL) : cutOut(id, DRAWINGS[id], colour);
  const box = id === 'artemis' ? '6 6 36 36' : '8 8 32 32';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${content}</svg>`;
}

/** The foreground of an Android layer: the icon at 1.5, centred, filling the 72-unit safe square. */
const layer = (content: string) =>
  svg(108, 108, `<g transform="translate(18 18) scale(1.5)">${content}</g>`);

/**
 * The three layers of an Android adaptive icon. `body` is another address for Artemis's picture:
 * `resvg` reads no webp, so it takes \`@ismou-workspace/mascot/artemis.png\` as a data URL.
 */
export function appIconLayers(
  id: AppIconId,
  { body = ARTEMIS_BODY_DATA_URL }: { body?: string } = {},
): { background: string; foreground: string; monochrome: string } {
  const { gradient, fill } = ground(id);
  return {
    background: svg(108, 108, `${gradient}<rect width="108" height="108" fill="${fill}"/>`),
    foreground: layer(foreground(id, body)),
    monochrome: layer(monochrome(id)),
  };
}
