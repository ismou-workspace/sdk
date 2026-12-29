import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isKind, KINDS, kindFaviconSvg, kindIconSvg, kindOf } from '../../src/brand/kind-icons.ts';

const SOURCES = join(import.meta.dirname, '../../src');

describe('kinds', () => {
  it('are read from the declared type, then from the name', () => {
    expect(kindOf('application/pdf', 'x.docx')).toBe('pdf');
    expect(kindOf('image/png')).toBe('image');
    expect(kindOf('audio/ogg')).toBe('audio');
    expect(kindOf('text/markdown')).toBe('markdown');
    expect(kindOf('application/octet-stream', 'Budget.XLSX')).toBe('spreadsheet');
    expect(kindOf('text/plain', 'notes.md')).toBe('markdown');
    expect(kindOf('text/plain', 'flow.mmd')).toBe('diagram');
    expect(kindOf('text/plain', 'a.log')).toBe('document');
    expect(kindOf('text/x-unknown')).toBe('document');
    expect(kindOf(null, 'archive.tar')).toBe('archive');
    expect(kindOf(undefined)).toBe('archive');
    expect(kindOf('application/x-thing', '.zip')).toBe('archive');
  });

  it('each have a drawing, on disk as the function draws it', async () => {
    for (const kind of KINDS) {
      expect(isKind(kind)).toBe(true);
      const svg = kindIconSvg(kind);
      expect(svg).toContain('viewBox="0 0 40 40"');
      expect(svg).not.toContain('undefined');
      const file = await readFile(join(SOURCES, `brand/kinds/${kind}.svg`), 'utf8');
      expect(file, `${kind}: run the icons script`).toBe(`${svg}\n`);
    }
    expect(isKind('text')).toBe(false);
  });

  it('each have a favicon: the drawing alone, its cut-outs transparent', () => {
    for (const kind of KINDS) {
      const svg = kindFaviconSvg(kind);
      expect(svg).toContain('viewBox="8 8 24 24"');
      // The ground is the only rect that is not masked: a favicon has none.
      expect(svg).not.toMatch(/<rect width="40" height="40" fill="#[0-9A-Fa-f]{6}"\/>/);
      expect(svg).toContain('mask="url(#kind-cut)"');
    }
  });
});
