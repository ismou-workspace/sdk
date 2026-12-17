import { describe, expect, it } from 'vitest';
import { MARK_TILE_RADIUS } from '../../src/brand/app-brands.ts';
import {
  FILE_ICON_DEFINITIONS,
  FILE_ICONS,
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

  it('knows its kinds', () => {
    expect(isFileKind('spreadsheet')).toBe(true);
    expect(isFileKind('folder')).toBe(false);
  });
});
