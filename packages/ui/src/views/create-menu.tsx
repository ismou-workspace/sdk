import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { Menu } from '../act/menu.tsx';
import type { MenuItem } from '../lib/types.ts';

/** Something another app knows how to create. */
export interface Creation {
  id: string;
  label: string;
  /** The app's name, under the label. */
  app: string;
  icon?: Extract<MenuItem, { id: string }>['icon'];
  media?: Extract<MenuItem, { id: string }>['media'];
  onSelect?: () => void;
  /** Models to start from, one level only. */
  templates?: { id: string; label: string; onSelect: () => void }[];
}

/** The app's own kinds, then what the others make, each under its name. */
export function createItems(
  own: MenuItem[],
  others: readonly Creation[],
  heading: string,
): MenuItem[] {
  if (others.length === 0) return own;
  return [
    ...own,
    'line',
    { heading },
    ...others.map(({ app, templates, ...creation }) => ({
      ...creation,
      hint: app,
      ...(templates && templates.length > 0 && { items: templates }),
    })),
  ];
}

/** The menu of the plus. A sheet on a phone, where the models take its place, with a way back. */
export function CreateMenu({
  own,
  others = [],
  trigger,
  open,
  onOpenChange,
}: {
  own: MenuItem[];
  others?: readonly Creation[];
  trigger: React.ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const t = useSharedMessages().ui.createMenu;
  return (
    <Menu
      items={createItems(own, others, t.withYourApps)}
      trigger={trigger}
      open={open}
      {...(onOpenChange && { onOpenChange })}
    />
  );
}
