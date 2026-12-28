import type { LiveStatus } from '@ismou-workspace/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

/** How long "Back online" stays. */
export const BACK_ONLINE_MS = 4000;

/**
 * Whether the page lost its connection: after `offline`, or a stream of changes lost while the
 * browser says it has no network. Back, every query is read again.
 */
export function useConnection() {
  const queryClient = useQueryClient();
  const [connection, setConnection] = useState<'away' | 'back'>();
  const away = useRef(false);

  const lose = useCallback(() => {
    away.current = true;
    setConnection('away');
  }, []);
  const recover = useCallback(() => {
    if (!away.current) return;
    away.current = false;
    setConnection('back');
    void queryClient.invalidateQueries();
  }, [queryClient]);

  useEffect(() => {
    window.addEventListener('offline', lose);
    window.addEventListener('online', recover);
    return () => {
      window.removeEventListener('offline', lose);
      window.removeEventListener('online', recover);
    };
  }, [lose, recover]);

  useEffect(() => {
    if (connection !== 'back') return;
    const timer = setTimeout(() => setConnection(undefined), BACK_ONLINE_MS);
    return () => clearTimeout(timer);
  }, [connection]);

  const onLiveStatus = useCallback(
    (status: LiveStatus) => {
      if (status === 'open') recover();
      else if (!navigator.onLine) lose();
    },
    [lose, recover],
  );

  return { connection, onLiveStatus };
}
