import { useAppSession } from '@ismou-workspace/app-client';
import { CORE_PROTOCOL_PATHS } from '@ismou-workspace/contracts';
import { AccountMenu } from '@ismou-workspace/ui';
import { useSignOut } from './use-sign-out.ts';

/** Account menu of an app: manage the account (on the core), or sign out. */
export function AppAccountMenu() {
  const { account, coreUrl } = useAppSession();
  const signOut = useSignOut();
  const accountPageUrl = new URL(CORE_PROTOCOL_PATHS.accountPage, coreUrl).href;

  return (
    <AccountMenu
      avatarSeed={account.avatar.kind === 'generated' ? account.avatar.seed : account.id}
      avatarUrl={account.avatar.kind === 'file' ? account.avatar.url : undefined}
      name={account.name}
      email={account.email}
      onSignOut={() => signOut.mutate()}
      signingOut={signOut.isPending}
      manageAccountLink={<a href={accountPageUrl} />}
    />
  );
}
