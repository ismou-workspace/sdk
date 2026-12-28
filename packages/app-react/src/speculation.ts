import { useLauncher } from '@ismou-workspace/app-client';
import { useEffect } from 'react';
import { isCurrentAppEntry } from './use-launcher.ts';

/**
 * Has the browser fetch the other apps ahead, as their links are approached: prefetch only, a
 * prerendered app would open live connections.
 */
export function useSpeculationRules(): void {
  const entries = useLauncher().data?.entries;
  const urls = JSON.stringify(
    entries?.filter((entry) => !entry.more && !isCurrentAppEntry(entry)).map(({ url }) => url) ??
      [],
  );
  useEffect(() => {
    const list = JSON.parse(urls) as string[];
    if (!list.length || !HTMLScriptElement.supports?.('speculationrules')) return;
    const script = document.createElement('script');
    script.type = 'speculationrules';
    script.textContent = JSON.stringify({
      prefetch: [{ source: 'list', urls: list, eagerness: 'moderate' }],
    });
    document.head.append(script);
    return () => script.remove();
  }, [urls]);
}
