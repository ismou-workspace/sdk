/** The palette of styles.css. An app's primary is one of them (`data-primary`). */
export type PaletteColor =
  | 'blue'
  | 'cyan'
  | 'green'
  | 'violet'
  | 'pink'
  | 'yellow'
  | 'orange'
  | 'red';

/** The apps whose mark is a glyph of ours: white, on a tile of their primary. */
export type GlyphAppBrand =
  | 'core'
  | 'account'
  | 'contacts'
  | 'drive'
  | 'calendar'
  | 'artemis'
  | 'mail'
  | 'notes'
  | 'pass'
  | 'admin';

/**
 * The apps whose mark is an outside product's own logo, as that product draws it: Office (the
 * ONLYOFFICE editors it embeds) and the Google bridge (Google).
 */
export type LogoAppBrand = 'office' | 'google';

/** The apps that have a brand mark (icon + favicon). */
export type AppBrand = GlyphAppBrand | LogoAppBrand;

interface AppBrandBase {
  /** Name of the mark, used as the favicon's title. */
  title: string;
  /** The app's primary colour: its accent, and the paint of a glyph mark. */
  primary: PaletteColor;
}

export interface GlyphBrandDefinition extends AppBrandBase {
  /**
   * The glyph as SVG markup on a 24px grid, drawn in white. Its cut-outs (even-odd: a calendar's
   * days, the mascot's eyes) let the tile's colour show through.
   */
  glyph: string;
}

export interface LogoBrandDefinition extends AppBrandBase {
  /** The product's logo, untouched: its SVG markup and the square `viewBox` it is drawn on. */
  logo: { viewBox: string; markup: string };
}

export type AppBrandDefinition = GlyphBrandDefinition | LogoBrandDefinition;

/**
 * The core's mark, Ismou Workspace's own (the sign-in, the account): an I of two triangles, the
 * top one upside down, their tips touching in the middle; leaning forward, the top one pushed
 * right and the bottom one left. Their outer corners are rounded like our controls, their tips
 * barely, so the shape stays crisp at 16px.
 */
const CORE_GLYPH =
  '<path fill="#fff" d="M6.646 4.076Q5.75 2.75 7.35 2.75L19.65 2.75Q21.25 2.75 20.119 3.881L12.212 11.788Q12 12 11.832 11.751ZM11.788 12.212Q12 12 12.168 12.249L17.354 19.924Q18.25 21.25 16.65 21.25L4.35 21.25Q2.75 21.25 3.881 20.119Z"/>';

/** The contacts app's mark: a person (round head, shoulders), one solid silhouette. */
const CONTACT_GLYPH =
  '<circle fill="#fff" cx="12" cy="7" r="4.5"/>' +
  '<path fill="#fff" d="M5 21.5A1.75 1.75 0 0 1 3.25 19.75C3.25 15.6 7.15 13.25 12 13.25S20.75 15.6 20.75 19.75A1.75 1.75 0 0 1 19 21.5Z"/>';

/** The drive mark: a folder, its tab on the top-left, one solid silhouette. */
const DRIVE_GLYPH =
  '<path fill="#fff" d="M4.25 4.5L8.6 4.5Q9.4 4.5 9.9 5.1L11.2 6.6Q11.6 7 12.2 7L19.75 7Q21.5 7 21.5 8.75L21.5 17.75Q21.5 19.5 19.75 19.5L4.25 19.5Q2.5 19.5 2.5 17.75L2.5 6.25Q2.5 4.5 4.25 4.5Z"/>';

/** The five days of the calendar's page: cut out of its glyph, painted white over it. */
const CALENDAR_DAYS =
  'M6.1 11L7.9 11Q8.5 11 8.5 11.6L8.5 13.4Q8.5 14 7.9 14L6.1 14Q5.5 14 5.5 13.4L5.5 11.6Q5.5 11 6.1 11ZM11.1 11L12.9 11Q13.5 11 13.5 11.6L13.5 13.4Q13.5 14 12.9 14L11.1 14Q10.5 14 10.5 13.4L10.5 11.6Q10.5 11 11.1 11ZM16.1 11L17.9 11Q18.5 11 18.5 11.6L18.5 13.4Q18.5 14 17.9 14L16.1 14Q15.5 14 15.5 13.4L15.5 11.6Q15.5 11 16.1 11ZM6.1 15.5L7.9 15.5Q8.5 15.5 8.5 16.1L8.5 17.9Q8.5 18.5 7.9 18.5L6.1 18.5Q5.5 18.5 5.5 17.9L5.5 16.1Q5.5 15.5 6.1 15.5ZM11.1 15.5L12.9 15.5Q13.5 15.5 13.5 16.1L13.5 17.9Q13.5 18.5 12.9 18.5L11.1 18.5Q10.5 18.5 10.5 17.9L10.5 16.1Q10.5 15.5 11.1 15.5Z';

/**
 * The calendar mark: a page with its two rings, five days cut out of it (even-odd) and painted
 * white (its inlay), corners rounded like the other glyphs.
 */
const CALENDAR_GLYPH =
  `<path fill="#fff" fill-rule="evenodd" d="M5.5 5L18.5 5Q21 5 21 7.5L21 18.5Q21 21 18.5 21L5.5 21Q3 21 3 18.5L3 7.5Q3 5 5.5 5Z${CALENDAR_DAYS}"/>` +
  '<rect fill="#fff" x="6.75" y="1.75" width="2.5" height="5.5" rx="1.25"/>' +
  '<rect fill="#fff" x="14.75" y="1.75" width="2.5" height="5.5" rx="1.25"/>';

/**
 * The ONLYOFFICE logo (Office embeds its editors): three stacked layers, blue, green, orange.
 * From selfhst/icons (`svg/onlyoffice.svg`).
 */
const ONLYOFFICE_LOGO =
  '<path d="M224 486.5 13.5 389.2c-17.9-8.5-17.9-21.6 0-29.4l73.3-34 136.5 63.3c17.9 8.5 46.8 8.5 64 0l136.5-63.3 73.3 34c17.9 8.5 17.9 21.6 0 29.4l-210.6 97.3c-16.5 7.7-45.3 7.7-62.5 0" style="fill-rule:evenodd;clip-rule:evenodd;fill:#ff6f3d"/>' +
  '<path d="M224 366.8 13.5 269.4c-17.9-8.5-17.9-21.6 0-29.4l71.7-33.2L224 271c17.9 8.5 46.8 8.5 64 0l138.8-64.1 71.8 33.2c17.9 8.5 17.9 21.6 0 29.4L288 366.8c-18 8.5-46.8 8.5-64 0" style="fill-rule:evenodd;clip-rule:evenodd;fill:#95c038"/>' +
  '<path d="M224 250.1 13.5 152.8c-17.9-8.5-17.9-21.6 0-29.4L224 26.1c17.9-8.5 46.8-8.5 64 0l210.6 97.3c17.9 8.5 17.9 21.6 0 29.4L288 250.1c-18 7.7-46.8 7.7-64 0" style="fill-rule:evenodd;clip-rule:evenodd;fill:#5dc0e8"/>';

/**
 * The Google "G" (the Google bridge), its four colours blended into one another.
 * From selfhst/icons (`svg/google.svg`).
 */
const GOOGLE_LOGO =
  '<path d="M502.2 209.5H261.1v99.1h137.8c-6.1 31.9-24.2 58.9-51.4 77-22.8 15.4-51.9 24.7-86.3 24.7-66.6 0-123.1-44.9-143.4-105.4h-.3l.3-.2c-5.1-15.4-8.1-31.7-8.1-48.6s3-33.3 8.1-48.6C138 147 194.6 102.1 261.2 102.1c37.7 0 71.2 13 98 38.2L432.5 67C388 25.4 330.2 0 261.1 0 161 0 74.7 57.5 32.6 141.3 15.1 175.7 5.1 214.6 5.1 256s10 80.3 27.5 114.7v.2C74.7 454.5 161 512 261.1 512c69.1 0 127.1-22.8 169.4-61.9 48.4-44.7 76.3-110.3 76.3-188.3.1-18.1-1.5-35.6-4.6-52.3" style="fill:#fc4c53"/>' +
  '<radialGradient id="google-yellow" cx="91.998" cy="254.653" r="224.709" gradientTransform="matrix(.8032 0 0 -1.0842 -7.184 568.69)" gradientUnits="userSpaceOnUse"><stop offset=".368" style="stop-color:#ffcf09"/><stop offset=".718" style="stop-color:#ffcf09;stop-opacity:.7"/><stop offset="1" style="stop-color:#ffcf09;stop-opacity:0"/></radialGradient>' +
  '<path d="M117.8 304.9h-.3l.3-.2c-5.1-15.4-8.1-31.7-8.1-48.6 0-17 3-33.3 8.1-48.6 12.8-38.3 40.2-70.2 75.3-88.6C169 86.9 138.3 64 104 54.2c-29.7 23.3-54.3 52.9-71.5 87C15.1 175.7 5.1 214.6 5.1 256s10 80.3 27.5 114.7v.2c28.3 56 76.5 100.3 135.3 123.4 24.6-22.5 44.7-53 58.6-88.7-50.9-12.4-92.1-51.1-108.7-100.7" style="fill:url(#google-yellow)"/>' +
  '<radialGradient id="google-green" cx="188.9" cy="-30.673" r="276.436" gradientTransform="matrix(1.317 -.1645 -.1248 -.9995 90.861 507.496)" gradientUnits="userSpaceOnUse"><stop offset=".383" style="stop-color:#34a853"/><stop offset=".706" style="stop-color:#34a853;stop-opacity:.7"/><stop offset="1" style="stop-color:#34a853;stop-opacity:0"/></radialGradient>' +
  '<path d="M34.5 374.4C77.2 456.1 162.4 512 261.1 512c69.1 0 127.1-22.8 169.4-61.9 48.4-44.7 76.3-110.3 76.3-188.3 0-4.5-.4-8.7-.6-13.1-59-19.4-126.6-26.7-197.2-17.9-16.4 2-32.2 5.1-47.8 8.7v69.1H399c-6.1 31.9-24.2 58.9-51.4 77-22.8 15.4-51.9 24.7-86.3 24.7-66.6 0-123.1-44.9-143.4-105.4h-.3l.3-.2c-.5-1.5-.7-3.1-1.2-4.6-32.5 21.3-60.2 46.5-82.2 74.3" style="fill:url(#google-green)"/>' +
  '<linearGradient id="google-blue" x1="521.402" x2="255.847" y1="398.065" y2="71.945" gradientTransform="matrix(1 0 0 -1 0 514)" gradientUnits="userSpaceOnUse"><stop offset=".671" style="stop-color:#4285f4"/><stop offset=".885" style="stop-color:#4285f4;stop-opacity:0"/></linearGradient>' +
  '<path d="M430.5 450.1c48.4-44.7 76.3-110.3 76.3-188.3 0-18.2-1.6-35.6-4.7-52.4h-241v99.1h137.8c-6.1 31.9-24.2 58.9-51.4 77-16.4 11-36.1 18.8-58.6 22.3l85.7 79.7c20.8-9.7 39.6-22.3 55.9-37.4" style="fill:url(#google-blue)"/>';

/**
 * The Artemis mark (the assistant): its mascot, the platform's (`Mascot`), as it rests. Its body
 * and its open eyes come from the mascot package's platform definition, set on this grid (a test
 * keeps them in step): the eyes are cut out of the body (even-odd), so they take the tile's colour, as the
 * calendar's days.
 */
const ARTEMIS_BODY =
  'M22.01 12L21.95 12.52L21.79 13.03L21.54 13.51L21.22 13.96L20.88 14.38L20.54 14.77L20.23 15.16L19.97 15.55L19.77 15.96L19.62 16.4L19.51 16.88L19.41 17.38L19.3 17.91L19.15 18.44L18.94 18.94L18.66 19.4L18.3 19.78L17.87 20.07L17.37 20.27L16.84 20.39L16.3 20.43L15.75 20.43L15.23 20.41L14.73 20.4L14.26 20.43L13.81 20.52L13.37 20.67L12.93 20.88L12.48 21.12L12 21.36L11.5 21.58L10.98 21.74L10.45 21.82L9.92 21.79L9.42 21.65L8.95 21.4L8.52 21.07L8.14 20.67L7.8 20.25L7.48 19.82L7.18 19.43L6.86 19.07L6.52 18.77L6.13 18.52L5.71 18.29L5.24 18.09L4.75 17.87L4.27 17.62L3.81 17.32L3.41 16.96L3.09 16.54L2.87 16.07L2.75 15.55L2.73 15.01L2.8 14.46L2.91 13.93L3.05 13.42L3.17 12.93L3.26 12.46L3.29 12L3.26 11.54L3.17 11.07L3.05 10.58L2.91 10.07L2.8 9.54L2.73 8.99L2.75 8.45L2.87 7.93L3.09 7.46L3.41 7.04L3.81 6.68L4.27 6.38L4.75 6.13L5.24 5.91L5.71 5.71L6.13 5.48L6.52 5.23L6.86 4.93L7.18 4.57L7.48 4.18L7.8 3.75L8.14 3.33L8.52 2.93L8.95 2.6L9.42 2.35L9.92 2.21L10.45 2.18L10.98 2.26L11.5 2.42L12 2.64L12.48 2.88L12.93 3.12L13.37 3.33L13.81 3.48L14.26 3.57L14.73 3.6L15.23 3.59L15.75 3.57L16.3 3.57L16.84 3.61L17.37 3.73L17.87 3.93L18.3 4.22L18.66 4.6L18.94 5.06L19.15 5.56L19.3 6.09L19.41 6.62L19.51 7.13L19.62 7.6L19.77 8.04L19.97 8.45L20.23 8.84L20.54 9.23L20.88 9.62L21.22 10.04L21.54 10.49L21.79 10.97L21.95 11.48Z';

/** The mascot's open eyes on the grid: two pills, as `Mascot` draws them at rest. */
const ARTEMIS_EYES =
  'M8.89 7.82A0.9 0.9 0 0 1 10.69 7.82L10.69 10.98A0.9 0.9 0 0 1 8.89 10.98ZM13.31 7.82A0.9 0.9 0 0 1 15.11 7.82L15.11 10.98A0.9 0.9 0 0 1 13.31 10.98Z';

const ARTEMIS_GLYPH = `<path fill="#fff" fill-rule="evenodd" d="${ARTEMIS_BODY}${ARTEMIS_EYES}"/>`;

/**
 * The mail app's mark: an envelope, its flap a V cut out of it (even-odd) down to the middle,
 * its corners rounded like the other glyphs.
 */
const MAIL_GLYPH =
  '<path fill="#fff" fill-rule="evenodd" d="M4 4.5L20 4.5Q22 4.5 22 6.5L22 17.5Q22 19.5 20 19.5L4 19.5Q2 19.5 2 17.5L2 6.5Q2 4.5 4 4.5ZM4.5 6.6L12 12L19.5 6.6L19.5 8.7L12 14.1L4.5 8.7Z"/>';

/**
 * The notes app's mark: a light bulb, its globe narrowing to a neck over its base, a glint cut
 * out of the globe (even-odd), corners rounded like the other glyphs.
 */
const NOTES_GLYPH =
  '<path fill="#fff" fill-rule="evenodd" d="M8.9 16C8.9 14.4 5 13.1 5 9A7 7 0 0 1 19 9C19 13.1 15.1 14.4 15.1 16L15.1 16.6Q15.1 17.5 14.2 17.5L9.8 17.5Q8.9 17.5 8.9 16.6ZM8.2 9A3.8 3.8 0 0 1 12 5.2L12 6.7A2.3 2.3 0 0 0 9.7 9Z"/>' +
  '<path fill="#fff" d="M10.75 18.75L13.25 18.75A1.375 1.375 0 0 1 13.25 21.5L10.75 21.5A1.375 1.375 0 0 1 10.75 18.75Z"/>';

/**
 * The pass app's mark (passwords): a key, its bow up left with its hole cut out (even-odd), its
 * blade down right with two teeth, corners rounded like the other glyphs.
 */
const PASS_GLYPH =
  '<path fill="#fff" fill-rule="evenodd" d="M2.82 7.42A5.42 5.42 0 1 1 13.66 7.42A5.42 5.42 0 1 1 2.82 7.42ZM6.11 7.42A2.13 2.13 0 1 1 10.37 7.42A2.13 2.13 0 1 1 6.11 7.42Z"/>' +
  '<path fill="#fff" d="M9.88 10.98L11.8 9.06L20.63 17.89Q21.18 18.44 20.63 18.99L18.17 21.45Q17.62 22 17.07 21.45L16.11 20.49Q15.57 19.95 16.11 19.4L17.21 18.3L16.46 17.55L15.09 18.92Q14.54 19.47 13.99 18.92L13.03 17.96Q12.49 17.41 13.03 16.87L14.4 15.5Z"/>';

/**
 * The administration mark: an eight-tooth cog with a round hub hole (even-odd), teeth rounded
 * like the other glyphs. Same visual weight as the core's mark and the person.
 */
const ADMIN_GLYPH =
  '<path fill="#fff" fill-rule="evenodd" d="M9.7 4.75Q10.35 4.48 10.4 3.78L10.5 2.5Q10.55 1.8 11.25 1.8L12.75 1.8Q13.45 1.8 13.5 2.5L13.6 3.78Q13.65 4.48 14.3 4.75A7.7 7.7 0 0 1 15.5 5.25Q16.15 5.51 16.68 5.06L17.65 4.22Q18.18 3.76 18.68 4.26L19.74 5.32Q20.24 5.82 19.78 6.35L18.94 7.32Q18.49 7.85 18.75 8.5A7.7 7.7 0 0 1 19.25 9.7Q19.52 10.35 20.22 10.4L21.5 10.5Q22.2 10.55 22.2 11.25L22.2 12.75Q22.2 13.45 21.5 13.5L20.22 13.6Q19.52 13.65 19.25 14.3A7.7 7.7 0 0 1 18.75 15.5Q18.49 16.15 18.94 16.68L19.78 17.65Q20.24 18.18 19.74 18.68L18.68 19.74Q18.18 20.24 17.65 19.78L16.68 18.94Q16.15 18.49 15.5 18.75A7.7 7.7 0 0 1 14.3 19.25Q13.65 19.52 13.6 20.22L13.5 21.5Q13.45 22.2 12.75 22.2L11.25 22.2Q10.55 22.2 10.5 21.5L10.4 20.22Q10.35 19.52 9.7 19.25A7.7 7.7 0 0 1 8.5 18.75Q7.85 18.49 7.32 18.94L6.35 19.78Q5.82 20.24 5.32 19.74L4.26 18.68Q3.76 18.18 4.22 17.65L5.06 16.68Q5.51 16.15 5.25 15.5A7.7 7.7 0 0 1 4.75 14.3Q4.48 13.65 3.78 13.6L2.5 13.5Q1.8 13.45 1.8 12.75L1.8 11.25Q1.8 10.55 2.5 10.5L3.78 10.4Q4.48 10.35 4.75 9.7A7.7 7.7 0 0 1 5.25 8.5Q5.51 7.85 5.06 7.32L4.22 6.35Q3.76 5.82 4.26 5.32L5.32 4.26Q5.82 3.76 6.35 4.22L7.32 5.06Q7.85 5.51 8.5 5.25A7.7 7.7 0 0 1 9.7 4.75ZM15.2 12A3.2 3.2 0 1 0 8.8 12A3.2 3.2 0 1 0 15.2 12Z"/>';

/**
 * Each palette colour, in hex for SVG files (favicons, file icons). They match the
 * `--<colour>` tokens of styles.css.
 */
export const PALETTE_HEX: Readonly<Record<PaletteColor, string>> = {
  blue: '#1a5cdf',
  cyan: '#0f919c',
  green: '#00882f',
  violet: '#8b35d2',
  pink: '#d40ebb',
  yellow: '#e8b53c',
  orange: '#e64e00',
  red: '#e70f37',
};

/**
 * The corner of a mark's tile on its 24px grid: the `rounded-mark` share of styles.css (28%),
 * so an app's icon, a file's icon and a thumbnail share one shape.
 */
export const MARK_TILE_RADIUS = 6.75;

/**
 * How much of the tile a glyph's 24px grid spans: the rest is the tile's colour around it. The
 * glyphs keep the share they had in the mobile apps' launcher icons, which reads well from a
 * home screen down to a 16px favicon.
 */
export const GLYPH_SCALE = 0.8;

export const APP_BRANDS: Readonly<
  Record<GlyphAppBrand, GlyphBrandDefinition> & Record<LogoAppBrand, LogoBrandDefinition>
> = {
  core: { title: 'Ismou', primary: 'blue', glyph: CORE_GLYPH },
  account: { title: 'Account', primary: 'blue', glyph: CORE_GLYPH },
  contacts: { title: 'Contacts', primary: 'orange', glyph: CONTACT_GLYPH },
  drive: { title: 'Drive', primary: 'violet', glyph: DRIVE_GLYPH },
  calendar: { title: 'Calendar', primary: 'green', glyph: CALENDAR_GLYPH },
  google: {
    title: 'Google',
    primary: 'violet',
    logo: { viewBox: '0 0 512 512', markup: GOOGLE_LOGO },
  },
  office: {
    title: 'Office',
    primary: 'yellow',
    logo: { viewBox: '0 0 512 512', markup: ONLYOFFICE_LOGO },
  },
  artemis: { title: 'Artemis', primary: 'pink', glyph: ARTEMIS_GLYPH },
  mail: { title: 'Mail', primary: 'red', glyph: MAIL_GLYPH },
  notes: { title: 'Notes', primary: 'yellow', glyph: NOTES_GLYPH },
  pass: { title: 'Pass', primary: 'cyan', glyph: PASS_GLYPH },
  admin: { title: 'Administration', primary: 'blue', glyph: ADMIN_GLYPH },
};

/**
 * The glyph as a standalone 24px SVG document (white on transparent), for CSS masks. A logo
 * brand has none: a product's logo is never recoloured.
 */
export function appGlyphSvg(brand: GlyphAppBrand): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${APP_BRANDS[brand].glyph}</svg>`;
}

/**
 * The app's favicon. A glyph brand: its white glyph on a rounded tile of its primary, flat: the
 * colour says which app, the glyph what it is, and both still read at 16px. A logo brand: the
 * product's logo, as it draws it.
 */
export function appFaviconSvg(brand: AppBrand): string {
  const definition: AppBrandDefinition = APP_BRANDS[brand];
  if ('logo' in definition) {
    const { title, logo } = definition;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${logo.viewBox}" width="64" height="64"><title>${title}</title>${logo.markup}</svg>`;
  }
  const { title, primary, glyph } = definition;
  // Rounded: floating point would write 2.3999999999999995.
  const inset = Math.round(((24 * (1 - GLYPH_SCALE)) / 2) * 1000) / 1000;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="64" height="64">',
    `<title>${title}</title>`,
    `<rect width="24" height="24" rx="${MARK_TILE_RADIUS}" fill="${PALETTE_HEX[primary]}"/>`,
    `<g transform="translate(${inset} ${inset}) scale(${GLYPH_SCALE})">${glyph}</g>`,
    '</svg>',
  ].join('');
}
