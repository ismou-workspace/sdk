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
  office: 'none',
  google: 'none',
  settings: 'none',
};

/** A drawing in its two colours: `bold` shapes the thing, `soft` is what is cut into it.
 *  A brand logo with its own colours uses `fullColor` instead, drawn as-is on the tile. */
interface Drawing {
  bold?(colour: string): string;
  soft?(colour: string): string;
  fullColor?(): string;
}

/** A 256-unit Phosphor icon, at half the tile. */
const glyph = (d: string) => (colour: string) =>
  `<path transform="translate(12 12) scale(.09375)" fill="${colour}" d="${d}"/>`;

/** The Google "G" logo, in its four colours, on a 24-unit box scaled to the tile. */
const GOOGLE_COLOR_LOGO =
  `<g transform="translate(8 8) scale(1.333)">` +
  `<path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>` +
  `<path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>` +
  `<path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>` +
  `<path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>` +
  `</g>`;

/** The ONLYOFFICE symbol: three stacked layers, each with its own gradient, on a 72x67 box. */
const ONLYOFFICE_LOGO =
  `<g transform="translate(4 6) scale(0.556)">` +
  `<defs>` +
  `<linearGradient id="ismou-office-g0" x1="35.9743" y1="78.6594" x2="35.9743" y2="29.0302" gradientUnits="userSpaceOnUse">` +
  `<stop stop-color="#FCC2B1"/><stop offset="0.8848" stop-color="#D9420B"/>` +
  `</linearGradient>` +
  `<linearGradient id="ismou-office-g1" x1="35.9743" y1="57.1713" x2="35.9743" y2="24.5316" gradientUnits="userSpaceOnUse">` +
  `<stop stop-color="#DEEDC9"/><stop offset="0.6606" stop-color="#8BBA25"/>` +
  `</linearGradient>` +
  `<linearGradient id="ismou-office-g2" x1="35.9743" y1="43.9547" x2="35.9743" y2="-0.460862" gradientUnits="userSpaceOnUse">` +
  `<stop stop-color="#C2EBFA"/><stop offset="1" stop-color="#26A8DE"/>` +
  `</linearGradient>` +
  `</defs>` +
  `<path fill-rule="evenodd" clip-rule="evenodd" d="M31.5033 65.7742L1.89184 52.1805C-0.630615 50.9937 -0.630615 49.1596 1.89184 48.0808L12.201 43.3337L31.3936 52.1805C33.9161 53.3672 37.974 53.3672 40.3868 52.1805L59.5794 43.3337L69.8886 48.0808C72.411 49.2675 72.411 51.1016 69.8886 52.1805L40.2771 65.7742C37.974 66.853 33.9161 66.853 31.5033 65.7742Z" fill="url(#ismou-office-g0)"/>` +
  `<path fill-rule="evenodd" clip-rule="evenodd" d="M31.5033 49.0516L1.89184 35.4578C-0.630615 34.2711 -0.630615 32.437 1.89184 31.3581L11.9817 26.719L31.5033 35.6736C34.0258 36.8603 38.0836 36.8603 40.4964 35.6736L60.0181 26.719L70.1079 31.3581C72.6304 32.5449 72.6304 34.379 70.1079 35.4578L40.4964 49.0516C37.974 50.2383 33.9161 50.2383 31.5033 49.0516Z" fill="url(#ismou-office-g1)"/>` +
  `<path fill-rule="evenodd" clip-rule="evenodd" d="M31.5033 32.7606L1.89184 19.1669C-0.630615 17.9801 -0.630615 16.146 1.89184 15.0672L31.5033 1.47344C34.0258 0.286685 38.0836 0.286685 40.4964 1.47344L70.1079 15.0672C72.6304 16.2539 72.6304 18.088 70.1079 19.1669L40.4964 32.7606C37.974 33.8395 33.9161 33.8395 31.5033 32.7606Z" fill="url(#ismou-office-g2)"/>` +
  `</g>`;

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
  office: { fullColor: () => ONLYOFFICE_LOGO },
  google: { fullColor: () => GOOGLE_COLOR_LOGO },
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
  const drawing = DRAWINGS[id];
  if (drawing.fullColor) return drawing.fullColor();
  const tint = APP_TINTS[id];
  const colours =
    tint === 'none' || tint === 'pink'
      ? { bold: TOKENS.colors.ink, soft: TOKENS.colors.white }
      : DRAWING_COLOURS[tint];
  const soft = id === 'drive' ? TOKENS.colors.white : colours.soft;
  return (drawing.bold?.(colours.bold) ?? '') + (drawing.soft?.(soft) ?? '');
}

/**
 * A drawing in one colour, its soft parts cut out of it: what is cut is transparent, not painted in
 * the ground's colour, so it shows whatever is behind the mark.
 */
function cutOut(id: AppIconId, drawing: Drawing, colour: string): string {
  if (drawing.fullColor) return drawing.fullColor();
  if (!drawing.soft || !drawing.bold) return drawing.bold?.(colour) ?? '';
  const cut = `ismou-${id}-cut`;
  return (
    `<mask id="${cut}" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">` +
    `<rect width="48" height="48" fill="#fff"/>${drawing.soft('#000')}</mask><g mask="url(#${cut})">${drawing.bold(colour)}</g>`
  );
}

/** The same in one black, what was soft cut out of it. Brand logos keep their colours. */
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
  const drawing = DRAWINGS[id];
  if (drawing.fullColor) return drawing.fullColor();
  return cutOut(id, drawing, '#000');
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
  if (id === 'artemis') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 6 36 36">${artemis(ARTEMIS_BODY_DATA_URL)}</svg>`;
  }
  const tint = APP_TINTS[id];
  const colour =
    tint === 'none' || tint === 'pink' ? TOKENS.colors.grey : DRAWING_COLOURS[tint].bold;
  const drawing = DRAWINGS[id];
  const content = drawing.fullColor ? drawing.fullColor() : cutOut(id, drawing, colour);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 32 32">${content}</svg>`;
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
