import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  APP_ICON_IDS,
  APP_TINTS,
  appFaviconSvg,
  appIconLayers,
  appIconSvg,
  DRAWING_COLOURS,
  TINTS,
  TOKENS,
} from '../../src/brand/app-icons.ts';

const SOURCES = join(import.meta.dirname, '../../src');
const parse = (svg: string) => {
  const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(document.querySelector('parsererror'), svg).toBeNull();
  return document.documentElement;
};

describe('the plain values', () => {
  it('are those of the stylesheet', async () => {
    const theme = await readFile(join(SOURCES, 'styles/theme.css'), 'utf8');
    const base = await readFile(join(SOURCES, 'styles/base.css'), 'utf8');
    const token = (name: string) =>
      new RegExp(`--${name}:\\s*([^;]+);`).exec(theme)?.[1] ??
      new RegExp(`--${name}:\\s*([^;]+);`).exec(base)?.[1];
    const kebab = (name: string) => name.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`);

    for (const [name, value] of Object.entries(TOKENS.colors)) {
      expect(token(name.startsWith('veil') ? kebab(name) : `color-${kebab(name)}`), name).toBe(
        value,
      );
    }
    for (const [name, value] of Object.entries(TOKENS.radii)) {
      expect(token(`radius-${name}`), name).toBe(`${value}px`);
    }
    for (const [name, value] of Object.entries(TOKENS.shadows)) {
      expect(token(`shadow-${name}`), name).toBe(value);
    }
    for (const [name, { soft, base: bold, ink }] of Object.entries(TINTS)) {
      expect(token(`color-${name}-soft`), name).toBe(soft);
      expect(token(`color-${name}`), name).toBe(bold);
      expect(token(`color-${name}-ink`) ?? token('color-ink'), name).toBe(ink);
    }
  });
});

describe('app icons', () => {
  it('are well formed, each with a gradient of its own', () => {
    for (const id of APP_ICON_IDS) {
      const svg = appIconSvg(id);
      expect(parse(svg).getAttribute('viewBox')).toBe('0 0 48 48');
      expect(svg).toContain(`fill="url(#ismou-${id})"`);
      expect(APP_TINTS[id]).toBeDefined();
    }
  });

  it('draw the app’s two colours', () => {
    expect(appIconSvg('mail')).toContain(`fill="${DRAWING_COLOURS.blue.bold}"`);
    expect(appIconSvg('mail')).toContain(`stroke="${DRAWING_COLOURS.blue.soft}"`);
    expect(appIconSvg('mail', { size: 64, title: 'Mail & co' })).toContain(
      'width="64" height="64"><title>Mail &amp; co</title>',
    );
  });

  it('draw Artemis as her picture and her eyes, light enough to inline', () => {
    const svg = appIconSvg('artemis');
    expect(svg).toContain('data:image/webp;base64,');
    expect(svg.length).toBeLessThan(5000);
  });

  it('come in three layers for Android', () => {
    // Brand logos (Google, Office) keep their own colours in every layer.
    const colourLogos = new Set(['google', 'office']);
    for (const id of APP_ICON_IDS) {
      const layers = appIconLayers(id);
      for (const layer of Object.values(layers)) {
        expect(parse(layer).getAttribute('viewBox')).toBe('0 0 108 108');
      }
      expect(layers.background).toContain('<rect width="108" height="108"');
      // One black only, apart from the white and black of a mask.
      if (!colourLogos.has(id)) {
        expect(layers.monochrome).not.toMatch(/#(?!000|fff)[0-9a-f]{3}/i);
      }
    }
    expect(appIconLayers('artemis', { body: 'data:image/png;base64,AA' }).foreground).toContain(
      'href="data:image/png;base64,AA"',
    );
  });

  it('favicons are the mark alone: no tile, and nothing of the ground', () => {
    // Brand logos (Google, Office) keep their own gradients; the others have none.
    const gradientLogos = new Set(['google', 'office']);
    for (const id of APP_ICON_IDS) {
      const svg = appFaviconSvg(id);
      expect(parse(svg).getAttribute('viewBox')).toBe(id === 'artemis' ? '6 6 36 36' : '8 8 32 32');
      if (!gradientLogos.has(id)) expect(svg, id).not.toContain('linearGradient');
      expect(svg, id).not.toContain('rx="12.96"');
    }
  });

  it('favicons cut their soft parts out, not in the ground’s colour', () => {
    expect(appFaviconSvg('mail')).toContain(`fill="${DRAWING_COLOURS.blue.bold}"`);
    expect(appFaviconSvg('mail')).not.toContain(DRAWING_COLOURS.blue.soft);
    expect(appFaviconSvg('mail')).toContain('mask="url(#ismou-mail-cut)"');
  });

  it('favicons draw the ink marks in grey, so they show on a dark tab', () => {
    expect(appFaviconSvg('settings')).toContain(`fill="${TOKENS.colors.grey}"`);
    expect(appFaviconSvg('settings')).not.toContain(TOKENS.colors.ink);
  });

  it('are on disk as the functions draw them', async () => {
    for (const id of APP_ICON_IDS) {
      const file = await readFile(join(SOURCES, `brand/icons/${id}.svg`), 'utf8');
      expect(file, `${id}: run the icons script`).toBe(`${appIconSvg(id)}\n`);
    }
  });
});
