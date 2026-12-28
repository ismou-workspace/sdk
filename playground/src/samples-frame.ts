import type { LauncherApp, MenuItem, ResultGroup } from '@ismou-workspace/ui';
import { FilePlusIcon, FolderPlusIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import { SAMPLES } from './samples.ts';

export const APPS: LauncherApp[] = [
  { id: 'artemis', name: 'Artemis', href: '#artemis', app: 'artemis' },
  { id: 'mail', name: 'Mail', href: '#mail', app: 'mail' },
  { id: 'calendar', name: 'Calendar', href: '#calendar', app: 'calendar' },
  { id: 'contacts', name: 'Contacts', href: '#contacts', app: 'contacts' },
  { id: 'drive', name: 'Drive', href: '#drive', app: 'drive' },
  { id: 'notes', name: 'Notes', href: '#notes', app: 'notes' },
  { id: 'pass', name: 'Pass', href: '#pass', app: 'pass' },
  { id: 'settings', name: 'Settings', href: '#settings', app: 'settings' },
];

export const DRIVE = { id: 'drive', name: 'Drive', app: 'drive' } as const;

export const ADD: MenuItem[] = [
  { id: 'folder', label: 'Folder', icon: FolderPlusIcon },
  { id: 'document', label: 'Document', icon: FilePlusIcon },
  { id: 'upload', label: 'Upload', icon: UploadSimpleIcon },
];

export const RESULTS: ResultGroup[] = [
  {
    id: 'drive',
    title: 'Drive',
    results: [
      { id: 'f', title: 'Mushrooms', detail: 'My Drive', media: { kind: 'folder' } },
      { id: 'p', title: 'Sunday’s cep', detail: 'Mushrooms', media: { image: SAMPLES.meadow } },
    ],
  },
  {
    id: 'contacts',
    title: 'Contacts',
    results: [
      {
        id: 'c',
        title: 'Charlotte',
        detail: 'Contact',
        media: { person: { name: 'Charlotte', photo: SAMPLES.poppies } },
      },
    ],
  },
];
