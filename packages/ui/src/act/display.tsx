import { useSharedMessages } from '@ismou-workspace/translations/react';
import {
  HouseSimpleIcon,
  type Icon,
  SlidersHorizontalIcon,
  StackIcon,
} from '@phosphor-icons/react';
import type { MenuItem } from '../lib/types.ts';
import { IconButton } from './icon-button.tsx';
import { Menu } from './menu.tsx';

export interface DisplayProps {
  items: MenuItem[];
  /** Something chosen here hides things: the icon fills. */
  active?: boolean;
  open?: boolean;
  className?: string;
}

/** How a page shows its things: order, filters, sources. */
export function Display({ items, active = false, open, className }: DisplayProps) {
  const t = useSharedMessages().ui.display;
  return (
    <Menu
      items={items}
      open={open}
      align="end"
      trigger={
        <IconButton
          icon={SlidersHorizontalIcon}
          label={t.label}
          data-active={active || undefined}
          weight={active ? 'fill' : 'regular'}
          {...(className !== undefined && { className })}
        />
      }
    />
  );
}

export interface SourceOption {
  id: string;
  label: string;
  icon: Icon;
}

/**
 * The lines of `Display` that pick where things come from: everything, at home, each source.
 * Nothing when there is no source but home.
 */
export function useSourceFilterItems(
  sources: SourceOption[],
  /** `all`, `home` or a source's id. */
  value: string,
  onChange: (value: string) => void,
): MenuItem[] {
  const t = useSharedMessages().ui.sourceFilter;
  if (sources.length === 0) return [];
  const options = [
    { id: 'all', label: t.everything, icon: StackIcon },
    { id: 'home', label: t.home, icon: HouseSimpleIcon },
    ...sources,
  ];
  return [
    { heading: t.show },
    ...options.map((option) => ({
      ...option,
      checked: option.id === value,
      onSelect: () => onChange(option.id),
    })),
  ];
}
