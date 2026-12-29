/**
 * The icon of each kind of thing Drive holds: a soft ground and a few pills. The corners are those
 * of whoever draws it. No React: servers serve them too.
 */
import type { Tint } from '@ismou-workspace/contracts';
import { DRAWING_COLOURS, TOKENS } from './tints.ts';

export const KINDS = [
  'folder',
  'document',
  'spreadsheet',
  'pdf',
  'presentation',
  'audio',
  'image',
  'video',
  'form',
  'markdown',
  'diagram',
  'code',
  'archive',
] as const;
export type Kind = (typeof KINDS)[number];

export function isKind(value: string): value is Kind {
  return (KINDS as readonly string[]).includes(value);
}

export const KIND_TINTS: Readonly<Record<Kind, Tint | 'none'>> = {
  folder: 'butter',
  document: 'blue',
  spreadsheet: 'mint',
  pdf: 'coral',
  presentation: 'peach',
  audio: 'lilac',
  image: 'none',
  video: 'lilac',
  form: 'coral',
  markdown: 'blue',
  diagram: 'mint',
  code: 'none',
  archive: 'none',
};

/** Kinds with no tint: a photo in ink on mist, code and the rest in grey. */
const PLAIN: Partial<Record<Kind, { soft: string; bold: string }>> = {
  image: { soft: TOKENS.colors.mist, bold: TOKENS.colors.ink },
  code: { soft: TOKENS.colors.mistDeep, bold: TOKENS.colors.grey },
  archive: { soft: TOKENS.colors.mistDeep, bold: TOKENS.colors.grey },
};

/** The shapes, on 40 units: `e` is the bold colour, `p` the ground's, for what is cut out. */
// biome-ignore format: drawings, as they are
const SHAPES: Readonly<Record<Kind, (e: string, p: string) => string>> = {
  folder: (e: string) => `<rect x="10" y="11" width="12" height="10" rx="4" fill="${e}" opacity=".5"/><rect x="10" y="14.500" width="20" height="14.500" rx="5" fill="${e}"/>`,
  document: (e: string) => `<rect x="11" y="11" width="18" height="4.4" rx="2.2" fill="${e}"/><rect x="11" y="18" width="18" height="4.4" rx="2.2" fill="${e}" opacity=".5"/><rect x="11" y="25" width="10" height="4.4" rx="2.2" fill="${e}"/>`,
  spreadsheet: (e: string) => `<rect x="11" y="11" width="8" height="8" rx="3" fill="${e}"/><rect x="21" y="11" width="8" height="8" rx="3" fill="${e}" opacity=".5"/><rect x="11" y="21" width="8" height="8" rx="3" fill="${e}" opacity=".5"/><rect x="21" y="21" width="8" height="8" rx="3" fill="${e}"/>`,
  pdf: (e: string, p: string) => `<rect x="12" y="10" width="16" height="20" rx="5" fill="${e}"/><rect x="16" y="15" width="8" height="3" rx="1.5" fill="${p}"/><rect x="16" y="21" width="5" height="3" rx="1.5" fill="${p}"/>`,
  presentation: (e: string) => `<rect x="10" y="12" width="20" height="12" rx="4" fill="${e}"/><rect x="15" y="26.5" width="10" height="3.5" rx="1.75" fill="${e}" opacity=".5"/>`,
  audio: (e: string) => ([[10,8],[15,16],[20,10],[25,18],[30,6]] as const).map(([x,h])=>`<rect x="${x-1.7}" y="${20-h/2}" width="3.4" height="${h}" rx="1.7" fill="${e}"/>`).join(''),
  image: (e: string) => `<circle cx="26" cy="14" r="3" fill="${e}"/><rect x="10" y="19" width="20" height="10" rx="5" fill="${e}"/>`,
  video: (e: string, p: string) => `<rect x="10" y="12" width="20" height="16" rx="6" fill="${e}"/><path d="M18 17.200v5.600l4.800-2.800z" fill="${p}" stroke="${p}" stroke-width="1.6" stroke-linejoin="round"/>`,
  form: (e: string) => `<rect x="11" y="11" width="18" height="5" rx="2.5" fill="${e}" opacity=".5"/><rect x="11" y="18.500" width="18" height="5" rx="2.5" fill="${e}" opacity=".5"/><circle cx="14" cy="28.500" r="2.500" fill="${e}"/><rect x="18.500" y="26.500" width="10.500" height="4" rx="2" fill="${e}"/>`,
  markdown: (e: string) => `<rect x="13.500" y="11" width="3.600" height="18" rx="1.8" fill="${e}"/><rect x="22" y="11" width="3.600" height="18" rx="1.8" fill="${e}"/><rect x="10" y="14.500" width="20" height="3.600" rx="1.8" fill="${e}" opacity=".5"/><rect x="10" y="22" width="20" height="3.600" rx="1.8" fill="${e}" opacity=".5"/>`,
  diagram: (e: string) => `<rect x="15" y="10" width="10" height="7" rx="3" fill="${e}"/><rect x="10" y="23" width="8.500" height="7" rx="3" fill="${e}" opacity=".5"/><rect x="21.500" y="23" width="8.500" height="7" rx="3" fill="${e}" opacity=".5"/><path d="M20 17v3.200M14.200 23v-2.800h11.600V23" fill="none" stroke="${e}" stroke-width="2.2"/>`,
  code: (e: string) => `<path d="m16 14-6 6 6 6m8-12 6 6-6 6" fill="none" stroke="${e}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  archive: (e: string) => `<rect x="11" y="11" width="18" height="7" rx="3.5" fill="${e}"/><rect x="13" y="20" width="14" height="10" rx="4" fill="${e}" opacity=".5"/>`,
};

const EXTENSIONS: Readonly<Record<string, Kind>> = {
  ...by('archive', 'zip rar 7z tar gz'),
  ...by('spreadsheet', 'xls xlsx ods csv'),
  ...by('presentation', 'ppt pptx odp key'),
  ...by('document', 'doc docx odt rtf pages txt log'),
  ...by('markdown', 'md markdown'),
  ...by('diagram', 'mmd mermaid'),
  ...by('code', 'js jsx ts tsx json html css py java c cpp cs go rs rb php sh sql xml yaml yml'),
  pdf: 'pdf',
};

function by(kind: Kind, extensions: string): Record<string, Kind> {
  return Object.fromEntries(extensions.split(' ').map((extension) => [extension, kind]));
}

/**
 * A file's kind, from the declared type when it says enough, the name's extension otherwise. A
 * folder, and a form (a fillable PDF), are known by who holds them, not by this.
 */
export function kindOf(contentType: string | null | undefined, name = ''): Kind {
  const type = (contentType ?? '').toLowerCase();
  if (type === 'application/pdf') return 'pdf';
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  if (type === 'text/markdown') return 'markdown';
  if (type === 'text/vnd.mermaid') return 'diagram';
  const dot = name.lastIndexOf('.');
  const byExtension = dot > 0 ? EXTENSIONS[name.slice(dot + 1).toLowerCase()] : undefined;
  if (byExtension) return byExtension;
  return type.startsWith('text/') ? 'document' : 'archive';
}

export function kindIconSvg(kind: Kind, size = 40): string {
  const tint = KIND_TINTS[kind];
  const colours = tint === 'none' ? PLAIN[kind] : DRAWING_COLOURS[tint];
  const { soft, bold } = colours ?? { soft: TOKENS.colors.mistDeep, bold: TOKENS.colors.grey };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}"><rect width="40" height="40" fill="${soft}"/>${SHAPES[kind](bold, soft)}</svg>`;
}

/**
 * A kind's drawing alone, for a browser tab: no ground, and what the drawing cuts out of itself is
 * transparent. Ink becomes the mid grey, which shows on a dark tab.
 */
export function kindFaviconSvg(kind: Kind): string {
  const tint = KIND_TINTS[kind];
  const colour = tint === 'none' ? TOKENS.colors.grey : DRAWING_COLOURS[tint].bold;
  // The shapes in white, the cut-outs in black: a mask that keeps the first and drops the second.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 24 24">` +
    `<mask id="kind-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">${SHAPES[kind]('#fff', '#000')}</mask>` +
    `<rect width="40" height="40" fill="${colour}" mask="url(#kind-cut)"/></svg>`
  );
}
