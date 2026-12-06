import { MARK_TILE_RADIUS, PALETTE_HEX } from './app-brands.ts';

/**
 * The kinds of files that have an icon of their own: what an app handling them (an editor, a
 * previewer) shows next to its actions ("Open with Office", "New spreadsheet").
 */
export const FILE_KINDS = [
  'document',
  'spreadsheet',
  'presentation',
  'form',
  'pdf',
  'markdown',
  'diagram',
] as const;

export type FileKind = (typeof FILE_KINDS)[number];

/**
 * Every file icon: the kinds apps serve, then what `FileTypeIcon` draws by itself (the
 * categories of files no app handles). Both sets share the same look, drawn by `fileIconSvg`; a
 * folder is the drive's own mark (`favicons/drive.svg`).
 */
export const FILE_ICONS = [
  ...FILE_KINDS,
  'image',
  'video',
  'audio',
  'archive',
  'code',
  'text',
  'other',
] as const;

export type FileIcon = (typeof FILE_ICONS)[number];

export interface FileIconDefinition {
  /** Name of the icon, as its title. */
  title: string;
  /** Its tile's colour. */
  color: string;
  /** The glyph as SVG markup on a 24px grid, drawn in white over the colour. */
  glyph: string;
}

/** Strokes of the glyphs: one weight, round ends, like the app marks' rounded corners. */
const STROKE =
  'fill="none" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';

/** What has no colour of the palette (Markdown, plain text, the rest): a quiet grey. */
const GREY = '#737985';

/** A page with its corner folded. */
const PAGE = `<path ${STROKE} d="M13 5.5H8.75Q7.5 5.5 7.5 6.75V17.25Q7.5 18.5 8.75 18.5H15.25Q16.5 18.5 16.5 17.25V9ZM13 5.5V9H16.5"/>`;

export const FILE_ICON_DEFINITIONS: Readonly<Record<FileIcon, FileIconDefinition>> = {
  // Lines of text, the last one shorter.
  document: {
    title: 'Document',
    color: PALETTE_HEX.blue,
    glyph: `<path ${STROKE} d="M7 7.5H17M7 10.5H17M7 13.5H17M7 16.5H13"/>`,
  },
  // A table's inner rules only, no frame: a header column and two rows, splitting the column's
  // visible height (its round caps included, 5.625 to 18.375) in even thirds.
  spreadsheet: {
    title: 'Spreadsheet',
    color: PALETTE_HEX.green,
    glyph: `<path ${STROKE} d="M10 6.5V17.5M6.5 9.875H17.5M6.5 14.125H17.5"/>`,
  },
  // A board on its stand.
  presentation: {
    title: 'Presentation',
    color: PALETTE_HEX.orange,
    glyph: `<rect ${STROKE} x="5.5" y="6" width="13" height="9" rx="1.5"/><path ${STROKE} d="M12 15V18.5M9.5 18.5H14.5M9 12L11 10L12.5 11.5L15 9"/>`,
  },
  // Two fields: a ticked box and an empty one, each with its label.
  form: {
    title: 'Form',
    color: PALETTE_HEX.violet,
    glyph: `<rect fill="#fff" x="6" y="6.75" width="4" height="4" rx="1"/><rect ${STROKE} x="6.5" y="13.75" width="3.5" height="3.5" rx="0.75"/><path ${STROKE} d="M12.5 8.75H18M12.5 15.5H18"/>`,
  },
  pdf: { title: 'PDF', color: PALETTE_HEX.red, glyph: PAGE },
  // The Markdown mark: an M and an arrow pointing down, in a frame.
  markdown: {
    title: 'Markdown',
    color: GREY,
    glyph: `<rect ${STROKE} x="4.5" y="7" width="15" height="10" rx="2"/><path ${STROKE} d="M7.5 14.5V9.5L9.75 12L12 9.5V14.5M15.5 9.5V14.5M13.75 12.75L15.5 14.5L17.25 12.75"/>`,
  },
  // Three nodes: one above, two below, linked.
  diagram: {
    title: 'Diagram',
    color: PALETTE_HEX.cyan,
    glyph: `<rect fill="#fff" x="9.5" y="5" width="5" height="4" rx="1"/><rect fill="#fff" x="5" y="15" width="5" height="4" rx="1"/><rect fill="#fff" x="14" y="15" width="5" height="4" rx="1"/><path ${STROKE} d="M12 9V12M7.5 15V12H16.5V15"/>`,
  },
  // A picture: its frame, the sun and a hill.
  image: {
    title: 'Image',
    color: PALETTE_HEX.red,
    glyph: `<rect ${STROKE} x="5.5" y="6.5" width="13" height="11" rx="1.5"/><circle fill="#fff" cx="9.5" cy="10" r="1.25"/><path ${STROKE} d="M5.75 16L10 12.25L13 14.75L14.75 13.25L18.25 16.25"/>`,
  },
  // A camera: its body and its lens.
  video: {
    title: 'Video',
    color: PALETTE_HEX.orange,
    glyph: `<rect ${STROKE} x="4.5" y="7.5" width="10.5" height="9" rx="1.5"/><path ${STROKE} d="M15 11L19.5 8.5V15.5L15 13Z"/>`,
  },
  // Two notes, beamed.
  audio: {
    title: 'Audio',
    color: PALETTE_HEX.orange,
    glyph: `<path ${STROKE} d="M10 16.5V7.5L17 6V15"/><circle fill="#fff" cx="8.25" cy="16.5" r="1.75"/><circle fill="#fff" cx="15.25" cy="15" r="1.75"/>`,
  },
  // A box: its lid, its body and the handle cut in it.
  archive: {
    title: 'Archive',
    color: PALETTE_HEX.yellow,
    glyph: `<rect ${STROKE} x="5.5" y="6.5" width="13" height="3.5" rx="1"/><path ${STROKE} d="M6.5 10V16.25Q6.5 17.5 7.75 17.5H16.25Q17.5 17.5 17.5 16.25V10M10.5 13H13.5"/>`,
  },
  // Angle brackets around a slash.
  code: {
    title: 'Code',
    color: PALETTE_HEX.cyan,
    glyph: `<path ${STROKE} d="M9 8.5L5.5 12L9 15.5M15 8.5L18.5 12L15 15.5M13 7L11 17"/>`,
  },
  // Lines of text of uneven lengths.
  text: {
    title: 'Text',
    color: GREY,
    glyph: `<path ${STROKE} d="M7 7.5H17M7 10.5H14M7 13.5H17M7 16.5H12"/>`,
  },
  other: { title: 'File', color: GREY, glyph: PAGE },
};

/** The icons of the kinds apps serve: the same as `FILE_ICON_DEFINITIONS`, for those only. */
export const FILE_KIND_ICONS: Readonly<Record<FileKind, FileIconDefinition>> =
  FILE_ICON_DEFINITIONS;

export function isFileKind(value: string): value is FileKind {
  return (FILE_KINDS as readonly string[]).includes(value);
}

/**
 * A file icon, as an SVG document: a rounded tile of its colour, flat like the app marks, its
 * white glyph over it. Those `FileTypeIcon` draws by itself are shipped as files in
 * `brand/file-icons/`, kept in sync with this by a test.
 */
export function fileIconSvg(icon: FileIcon): string {
  const { title, color, glyph } = FILE_ICON_DEFINITIONS[icon];
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="64" height="64">',
    `<title>${title}</title>`,
    `<rect width="24" height="24" rx="${MARK_TILE_RADIUS}" fill="${color}"/>`,
    glyph,
    '</svg>',
  ].join('');
}

/** A kind's icon, as an app serves it (`/icons/<kind>.svg`). */
export function kindIconSvg(kind: FileKind): string {
  return fileIconSvg(kind);
}
