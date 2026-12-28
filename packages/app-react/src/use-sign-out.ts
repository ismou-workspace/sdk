import { navigateToUrl } from '@ismou-workspace/web-kit';
import { useMutation } from '@tanstack/react-query';
import { signOut } from './sign-out.api.ts';

/** Ends the app session, then follows the redirect the app server chose. */
export function useSignOut() {
  return useMutation({
    mutationFn: signOut,
    onSuccess: ({ redirectTo }) => navigateToUrl(redirectTo),
  });
}
