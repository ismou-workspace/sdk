import { startLiveUpdates } from '@ismou-workspace/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { documentVisibility } from './document-visibility.ts';

/** While mounted, the page's queries follow the changes the core streams. */
export function LiveUpdates() {
  const queryClient = useQueryClient();
  useEffect(
    () => startLiveUpdates({ queryClient, visibility: documentVisibility(document) }),
    [queryClient],
  );
  return null;
}
