import { describe, expect, it } from 'vitest';
import { MARK_TILE_RADIUS, PALETTE_HEX } from '../../src/brand/app-brands.ts';
import {
  FILE_ICON_DEFINITIONS,
  FILE_ICONS,
  FILE_KIND_ICONS,
  FILE_KINDS,
  fileIconSvg,
  isFileKind,
  kindIconSvg,
} from '../../src/brand/kind-icons.ts';

describe('file icons', () => {
  it.each(FILE_ICONS)(
    'draws the %s icon as a white glyph on a rounded tile of its colour',
    (icon) => {
      const svg = new DOMParser().parseFromString(fileIconSvg(icon), 'image/svg+xml');
      const { title, color } = FILE_ICON_DEFINITIONS[icon];

      expect(svg.querySelector('parsererror')).toBeNull();
      expect(svg.querySelector('title')?.textContent).toBe(title);
      const tile = svg.querySelector('rect');
      expect(tile?.getAttribute('rx')).toBe(String(MARK_TILE_RADIUS));
      expect(tile?.getAttribute('fill')).toBe(color);
      expect(svg.querySelector('linearGradient, feTurbulence')).toBeNull();
      const glyph = [...svg.documentElement.children].slice(2);
      expect(glyph.length).toBeGreaterThan(0);
      for (const shape of glyph) {
        expect([shape.getAttribute('fill'), shape.getAttribute('stroke')]).toContain('#fff');
      }
    },
  );

  // The shipped files are generated: `pnpm --filter @ismou-workspace/ui test -u` writes them again.
  it.each(FILE_ICONS)('ships file-icons/%s.svg in sync with its definition', async (icon) => {
    await expect(fileIconSvg(icon)).toMatchFileSnapshot(`../../src/brand/file-icons/${icon}.svg`);
  });

  it('serves each kind the same icon as the one drawn for it', () => {
    for (const kind of FILE_KINDS) expect(kindIconSvg(kind)).toBe(fileIconSvg(kind));
  });

  it('paints each kind the colour people know it by', () => {
    expect(FILE_KIND_ICONS.document.color).toBe(PALETTE_HEX.blue);
    expect(FILE_KIND_ICONS.spreadsheet.color).toBe(PALETTE_HEX.green);
    expect(FILE_KIND_ICONS.presentation.color).toBe(PALETTE_HEX.orange);
    expect(FILE_KIND_ICONS.form.color).toBe(PALETTE_HEX.violet);
    expect(FILE_KIND_ICONS.pdf.color).toBe(PALETTE_HEX.red);
    expect(FILE_KIND_ICONS.diagram.color).toBe(PALETTE_HEX.cyan);
    expect(Object.values(PALETTE_HEX)).not.toContain(FILE_KIND_ICONS.markdown.color);
  });

  it('knows its kinds', () => {
    expect(isFileKind('spreadsheet')).toBe(true);
    expect(isFileKind('folder')).toBe(false);
  });
});
