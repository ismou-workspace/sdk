import { describe, expect, it } from 'vitest';
import {
  APP_BRANDS,
  type AppBrand,
  appFaviconSvg,
  appGlyphSvg,
  type GlyphAppBrand,
  type LogoAppBrand,
  MARK_TILE_RADIUS,
  PALETTE_HEX,
} from '../../src/brand/app-brands.ts';
import accountFavicon from '../../src/brand/favicons/account.svg?raw';
import adminFavicon from '../../src/brand/favicons/admin.svg?raw';
import artemisFavicon from '../../src/brand/favicons/artemis.svg?raw';
import calendarFavicon from '../../src/brand/favicons/calendar.svg?raw';
import contactsFavicon from '../../src/brand/favicons/contacts.svg?raw';
import coreFavicon from '../../src/brand/favicons/core.svg?raw';
import driveFavicon from '../../src/brand/favicons/drive.svg?raw';
import googleFavicon from '../../src/brand/favicons/google.svg?raw';
import mailFavicon from '../../src/brand/favicons/mail.svg?raw';
import notesFavicon from '../../src/brand/favicons/notes.svg?raw';
import officeFavicon from '../../src/brand/favicons/office.svg?raw';
import passFavicon from '../../src/brand/favicons/pass.svg?raw';

const BRANDS = Object.keys(APP_BRANDS) as AppBrand[];
const GLYPH_BRANDS = BRANDS.filter((brand) => 'glyph' in APP_BRANDS[brand]) as GlyphAppBrand[];
const LOGO_BRANDS = BRANDS.filter((brand) => 'logo' in APP_BRANDS[brand]) as LogoAppBrand[];
const FILES: Record<AppBrand, string> = {
  core: coreFavicon,
  account: accountFavicon,
  contacts: contactsFavicon,
  drive: driveFavicon,
  calendar: calendarFavicon,
  google: googleFavicon,
  office: officeFavicon,
  artemis: artemisFavicon,
  mail: mailFavicon,
  notes: notesFavicon,
  pass: passFavicon,
  admin: adminFavicon,
};

function parse(markup: string): Document {
  return new DOMParser().parseFromString(markup, 'image/svg+xml');
}

describe('app brands', () => {
  it('has a glyph or a logo for every brand', () => {
    expect([...GLYPH_BRANDS, ...LOGO_BRANDS].sort()).toEqual([...BRANDS].sort());
    expect(LOGO_BRANDS.sort()).toEqual(['google', 'office']);
  });

  it.each(GLYPH_BRANDS)(
    'draws the %s favicon as its white glyph on a tile of its primary',
    (brand) => {
      const svg = parse(appFaviconSvg(brand));

      expect(svg.querySelector('parsererror')).toBeNull();
      expect(svg.querySelector('title')?.textContent).toBe(APP_BRANDS[brand].title);
      const tile = svg.querySelector('rect');
      expect(tile?.getAttribute('fill')).toBe(PALETTE_HEX[APP_BRANDS[brand].primary]);
      expect(tile?.getAttribute('rx')).toBe(String(MARK_TILE_RADIUS));
      expect(svg.querySelector('g [fill="#fff"]')).not.toBeNull();
      expect(svg.querySelector('linearGradient, feTurbulence')).toBeNull();
    },
  );

  it.each(LOGO_BRANDS)('draws the %s favicon as its product logo, untouched', (brand) => {
    const { title, logo } = APP_BRANDS[brand];
    const markup = appFaviconSvg(brand);
    const svg = parse(markup);

    expect(svg.querySelector('parsererror')).toBeNull();
    expect(svg.documentElement.getAttribute('viewBox')).toBe(logo.viewBox);
    expect(svg.querySelector('title')?.textContent).toBe(title);
    expect(markup).toContain(logo.markup);
    expect(svg.querySelector('mask, feTurbulence')).toBeNull();
  });

  it.each(GLYPH_BRANDS)('gives the %s glyph alone, white on a 24px grid', (brand) => {
    const svg = parse(appGlyphSvg(brand));

    expect(svg.querySelector('parsererror')).toBeNull();
    expect(svg.documentElement.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.querySelector('[fill="#fff"]')).not.toBeNull();
  });

  it.each(BRANDS)('ships favicons/%s.svg in sync with its definition', (brand) => {
    expect(FILES[brand].trim()).toBe(appFaviconSvg(brand));
  });
});
