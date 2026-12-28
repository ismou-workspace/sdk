import { LocaleProvider } from '@ismou-workspace/translations/react';
import { renderHook } from '@testing-library/react';
import type * as React from 'react';
import { describe, expect, it } from 'vitest';
import { useTranslator } from '../src/use-translator.ts';

const inLocale =
  (locale: 'en' | 'fr') =>
  ({ children }: { children: React.ReactNode }) => (
    <LocaleProvider locale={locale}>{children}</LocaleProvider>
  );

describe('useTranslator', () => {
  it('speaks the language of the provider, English outside one', () => {
    expect(renderHook(() => useTranslator().locale).result.current).toBe('en');
    expect(
      renderHook(() => useTranslator().locale, { wrapper: inLocale('fr') }).result.current,
    ).toBe('fr');
  });

  it('keeps the same translator while the language does not change', () => {
    const { result, rerender } = renderHook(() => useTranslator(), { wrapper: inLocale('fr') });
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
