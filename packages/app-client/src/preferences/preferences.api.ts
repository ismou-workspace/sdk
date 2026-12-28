import {
  AccountPreferencesSchema,
  type AppSessionState,
  CORE_API_PATHS,
  type DisplayPreferencesPatch,
} from '@ismou-workspace/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { relayed } from '../entities/entities.api.ts';
import { fetchJson } from '../http/fetch-json.ts';
import { APP_SESSION_QUERY_KEY } from '../session/app-session.api.ts';

export function updateDisplayPreferences(patch: DisplayPreferencesPatch) {
  return fetchJson(relayed(CORE_API_PATHS.displayPreferences), AccountPreferencesSchema, {
    method: 'PATCH',
    body: patch,
  });
}

/** Changes the session's preferences at once, then the core's; puts them back if it refuses. */
export function useSetCompactRows(): (compact: boolean) => void {
  const queryClient = useQueryClient();

  /** Writes the choice in the session the app renders with; answers the one it replaces. */
  function show(compactRows: boolean): boolean | undefined {
    let previous: boolean | undefined;
    queryClient.setQueryData<AppSessionState>(APP_SESSION_QUERY_KEY, (session) => {
      if (session?.status !== 'authenticated') return session;
      previous = session.preferences.compactRows;
      return { ...session, preferences: { ...session.preferences, compactRows } };
    });
    return previous;
  }

  const { mutate } = useMutation({
    mutationFn: updateDisplayPreferences,
    // One after the other: the core ends on the last choice.
    scope: { id: 'display-preferences' },
    onMutate: async ({ compactRows }) => {
      // A read under way would bring the old choice back.
      await queryClient.cancelQueries({ queryKey: APP_SESSION_QUERY_KEY });
      return { previous: show(compactRows) };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous !== undefined) show(context.previous);
    },
  });

  return useCallback((compactRows: boolean) => mutate({ compactRows }), [mutate]);
}
