import { describe, expect, it } from 'vitest';
import { ApiErrorBodySchema } from '../src/api-error.ts';
import { IconNameSchema, LauncherTintSchema, PLATFORM_ICONS, TintSchema } from '../src/looks.ts';
import { AccountClaimsSchema, PREFERENCES_CLAIM } from '../src/oidc.ts';
import {
  AccountPreferencesSchema,
  DEFAULT_PREFERENCES,
  DisplayPreferencesPatchSchema,
} from '../src/preferences.ts';

const claims = {
  sub: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
  email: 'ada@example.com',
  name: 'Ada',
};

describe('looks', () => {
  it('keeps pink to the launcher', () => {
    expect(TintSchema.safeParse('pink').success).toBe(false);
    expect(LauncherTintSchema.safeParse('pink').success).toBe(true);
  });

  it('takes any icon name on the wire, listed or not', () => {
    for (const name of PLATFORM_ICONS) expect(IconNameSchema.safeParse(name).success).toBe(true);
    expect(IconNameSchema.safeParse('not-drawn-yet').success).toBe(true);
    expect(IconNameSchema.safeParse('<svg>').success).toBe(false);
    expect(new Set(PLATFORM_ICONS).size).toBe(PLATFORM_ICONS.length);
  });
});

describe('preferences', () => {
  it('are whole, and travel in the ID token beside `locale`', () => {
    expect(AccountPreferencesSchema.parse(DEFAULT_PREFERENCES)).toEqual(DEFAULT_PREFERENCES);
    expect(AccountPreferencesSchema.safeParse({ locale: 'en' }).success).toBe(false);
    const { locale: _, ...others } = DEFAULT_PREFERENCES;
    expect(
      AccountClaimsSchema.parse({ ...claims, [PREFERENCES_CLAIM]: others })[PREFERENCES_CLAIM],
    ).toEqual(others);
  });

  it('let an app change the density and nothing else', () => {
    expect(DisplayPreferencesPatchSchema.safeParse({ compactRows: true }).success).toBe(true);
    expect(
      DisplayPreferencesPatchSchema.safeParse({ compactRows: true, locale: 'fr' }).success,
    ).toBe(false);
  });
});

describe('API errors', () => {
  it('say what is wrong with each field', () => {
    const body = { error: { message: 'Check the address.', fields: { address: 'Incomplete.' } } };
    expect(ApiErrorBodySchema.parse(body)).toEqual(body);
  });
});
