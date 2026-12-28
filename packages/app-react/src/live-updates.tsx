import { type LiveUpdatesOptions, startLiveUpdates } from '@ismou-workspace/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { documentVisibility } from './document-visibility.ts';

/** While mounted, the page's queries follow the changes the core streams. */
export function LiveUpdates({
  onNotification,
  onStatus,
}: Pick<LiveUpdatesOptions, 'onNotification' | 'onStatus'>) {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      startLiveUpdates({
        queryClient,
        visibility: documentVisibility(document),
        ...(onNotification && { onNotification }),
        ...(onStatus && { onStatus }),
      }),
    [queryClient, onNotification, onStatus],
  );
  return null;
}
