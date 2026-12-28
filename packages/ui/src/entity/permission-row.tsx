import { useSharedMessages } from '@ismou-workspace/translations/react';
import type { Icon } from '@phosphor-icons/react';
import { AppIcon } from '../show/app-icon.tsx';
import { Badge } from '../show/badge.tsx';
import { Media } from '../show/media.tsx';

export interface Permission {
  id: string;
  /** A verb: what the app will do. */
  label: string;
  /** One line of what that allows. */
  description?: string;
  icon: Icon | string;
  /** The apps it will speak to. */
  apps?: { name: string; icon: string }[];
  /** Asked since the last agreement. */
  isNew?: boolean;
}

/** One right, explained without a code name. */
export function PermissionRow({ label, description, icon, apps, isNew }: Omit<Permission, 'id'>) {
  const t = useSharedMessages().ui.permission;
  return (
    <li className="flex min-h-14 items-center gap-3 p-2">
      <Media icon={icon} size={44} />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {description && <small className="block text-grey text-small">{description}</small>}
        {apps && apps.length > 0 && (
          <span className="mt-1 flex gap-1">
            {apps.map((app) => (
              <span key={app.name} role="img" aria-label={app.name} className="block size-7">
                <AppIcon src={app.icon} size={28} />
              </span>
            ))}
          </span>
        )}
      </span>
      {isNew && <Badge tone="info">{t.new}</Badge>}
    </li>
  );
}
