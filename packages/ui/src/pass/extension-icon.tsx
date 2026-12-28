import { useSharedMessages } from '@ismou-workspace/translations/react';
import { LockSimpleIcon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';
import { AppIcon } from '../show/app-icon.tsx';

export interface ExtensionIconProps {
  /** How many logins the open site has; nothing for none. */
  count?: number;
  /** The vault is closed: a padlock, so that one needn't open it to know. */
  locked?: boolean;
  className?: string;
}

/** Pass's icon in the browser's bar. */
export function ExtensionIcon({ count = 0, locked = false, className }: ExtensionIconProps) {
  const t = useSharedMessages().ui.extensionIcon;
  const name = locked ? t.locked : count > 0 ? t.logins(count) : t.name;
  return (
    <span role="img" aria-label={name} className={cn('relative inline-flex size-7', className)}>
      <AppIcon app="pass" size={28} />
      {(locked || count > 0) && (
        <span
          aria-hidden
          data-tiny
          className="absolute -top-1 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 font-medium text-tiny text-white tabular-nums"
        >
          {locked ? <LockSimpleIcon weight="fill" className="size-3" /> : count}
        </span>
      )}
    </span>
  );
}
