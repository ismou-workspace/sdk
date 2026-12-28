import { createTranslator, type Translator } from '@ismou-workspace/translations';
import { useLocale } from '@ismou-workspace/translations/react';
import { useMemo } from 'react';

/** Translator of the platform's names (permissions, entities…) in the language spoken here. */
export function useTranslator(): Translator {
  const locale = useLocale();
  return useMemo(() => createTranslator(locale), [locale]);
}
