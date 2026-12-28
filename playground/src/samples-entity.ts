import type { Permission, PermissionFamily } from '@ismou-workspace/ui';

export const REMIND: Permission = {
  id: 'remind',
  label: 'Remind birthdays',
  description: 'Send notifications',
  icon: 'bell',
};

export const FAMILIES: PermissionFamily[] = [
  {
    id: 'moments',
    title: 'Your moments',
    permissions: [
      { id: 'read', label: 'Read them', icon: 'calendar-blank' },
      { id: 'add', label: 'Add some', icon: 'plus', isNew: true },
    ],
  },
  {
    id: 'people',
    title: 'People',
    permissions: [{ id: 'find', label: 'Find people of the house', icon: 'magnifying-glass' }],
  },
];
