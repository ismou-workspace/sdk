import type { AccountPreferences } from '@ismou-workspace/contracts';
import { type DisplayPreferences, setDisplayPreferences } from '@ismou-workspace/ui';
import { useEffect } from 'react';

/** Where the last display preferences are kept, to apply before the session is read. */
const STORAGE_KEY = 'ismou-display';

/** The last preferences seen here, applied before the first paint. */
export function applyStoredDisplay(): void {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? 'null',
    ) as DisplayPreferences | null;
    if (stored) setDisplayPreferences(stored);
  } catch {
    // No storage, or something else in it: the account's own arrive with the session.
  }
}

/** Applies the account's display preferences, and keeps them for the next load. */
export function useDisplayPreferences({ compactRows, reducedMotion }: AccountPreferences): void {
  useEffect(() => {
    const display: DisplayPreferences = {
      rows: compactRows ? 'compact' : 'comfortable',
      motion: reducedMotion ? 'reduced' : 'full',
    };
    setDisplayPreferences(display);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(display));
    } catch {
      // No storage: the next load waits for the session.
    }
  }, [compactRows, reducedMotion]);
}
