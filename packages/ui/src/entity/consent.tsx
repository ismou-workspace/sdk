import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';
import { type Permission, PermissionRow } from './permission-row.tsx';

export interface PermissionFamily {
  id: string;
  /** What the rights are about: "Your moments". */
  title: string;
  permissions: Permission[];
}

export interface ConsentProps {
  app: { name: string; icon: string; origin: string };
  families: readonly PermissionFamily[];
  onAccept: () => void;
  onDeny: () => void;
  busy?: boolean;
  /** Why the answer couldn't be saved. */
  error?: React.ReactNode;
  className?: string;
}

/** What is new first: the families asking for more, and in each the new rights. */
export function newFirst(families: readonly PermissionFamily[]): PermissionFamily[] {
  const fresh = (permission: Permission) => Number(Boolean(permission.isNew));
  return families
    .map((family) => ({
      ...family,
      permissions: [...family.permissions].sort((a, b) => fresh(b) - fresh(a)),
    }))
    .sort((a, b) => Number(b.permissions.some(fresh)) - Number(a.permissions.some(fresh)));
}

/** An app asks, by family and in verbs. Refusing is as big as accepting. */
export function Consent({
  app,
  families,
  onAccept,
  onDeny,
  busy = false,
  error,
  className,
}: ConsentProps) {
  const t = useSharedMessages().ui.consent;
  return (
    <section
      data-screen
      className={cn(
        'mx-auto flex w-full max-w-130 flex-col items-center gap-4 text-center phone:min-h-dvh phone:px-4 phone:pt-7',
        className,
      )}
    >
      <img data-free-corners src={app.icon} alt="" className="size-24 rounded-app object-cover" />
      <div>
        <h1 className="text-title text-balance">{t.title(app.name)}</h1>
        <p className="mt-1 text-grey text-small wrap-anywhere">{app.origin}</p>
      </div>
      <div data-surface className="w-full rounded-box bg-white p-2 text-left shadow-rest">
        {newFirst(families).map((family) => (
          <section key={family.id}>
            <h2 className="px-5 pt-2 pb-1 font-medium">{family.title}</h2>
            <ul>
              {family.permissions.map(({ id, ...permission }) => (
                <PermissionRow key={id} {...permission} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      {error}
      <div className="flex justify-center gap-2 phone:sticky phone:bottom-0 phone:mt-auto phone:grid phone:w-full phone:grid-cols-2 phone:bg-white phone:py-4">
        <Button size="large" onClick={onDeny} disabled={busy}>
          {t.deny}
        </Button>
        <Button size="large" variant="ink" onClick={onAccept} busy={busy}>
          {t.accept}
        </Button>
      </div>
    </section>
  );
}
