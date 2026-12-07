import type { Dictionary } from '../dictionary.ts';

export const en: Dictionary = {
  entities: {
    account: { singular: 'User', plural: 'Users' },
    app: { singular: 'Application', plural: 'Applications' },
  },
  permissionNamespaces: {
    account: 'Profile',
    admin: 'Administration',
    directory: 'Directory',
  },
  permissions: {
    'account:read': {
      label: 'View profile',
      description: 'Read the name and email address of the account.',
    },
    'account:write': {
      label: 'Edit profile',
      description: 'Change the name and profile information of the account.',
    },
    'admin:accounts:read': {
      label: 'View users',
      description: 'List every user of the platform and their permissions.',
    },
    'admin:accounts:write': {
      label: 'Manage users',
      description: 'Change the permissions of any user.',
    },
    'admin:apps:read': {
      label: 'View applications',
      description: 'List the enrolled applications and what they may do.',
    },
    'admin:apps:write': {
      label: 'Manage applications',
      description: 'Enroll new applications and revoke existing ones.',
    },
    'admin:logs:read': {
      label: 'View activity logs',
      description: 'Read who did what on the platform, and from which application.',
    },
    'directory:read': {
      label: 'Find users',
      description: 'Search other users by name or email, to share with them.',
    },
  },
  anyTypePermissions: {
    heading: 'Every type',
    read: {
      label: 'See entities of every type',
      description: 'Find and read whatever the apps keep: files, events, contacts and more.',
    },
    write: {
      label: 'Change entities of every type',
      description: 'Create, change and delete whatever the apps keep.',
    },
    share: {
      label: 'Share entities of every type',
      description: 'Share whatever the apps keep with other users.',
    },
    other: (name) => ({
      label: `“${name}” on entities of every type`,
      description: `Whatever “${name}” allows, on the entities of every app.`,
    }),
  },
  shareLevels: {
    reader: { label: 'Reader', description: 'Can view' },
    writer: { label: 'Writer', description: 'Can view and edit' },
    manager: { label: 'Manager', description: 'Can edit and share' },
    custom: { label: 'Custom', description: 'Some permissions' },
    owner: { label: 'Owner', description: 'Full access' },
  },
  activityActions: {
    'account:registered': 'Registered',
    'account:signed-in': 'Signed in',
    'account:sign-in-failed': 'Failed sign-in',
    'account:signed-out': 'Signed out',
    'account:profile-updated': 'Updated their profile',
    'account:password-changed': 'Changed their password',
    'account:deleted': 'Deleted their account',
    'admin:permissions-changed': 'Changed permissions',
    'admin:repository-added': 'Added an app repository',
    'admin:repository-updated': 'Changed an app repository',
    'admin:repository-removed': 'Removed an app repository',
    'admin:marketplace-updated': 'Changed the marketplace settings',
    'admin:sign-up-updated': 'Changed who may sign up',
    'admin:invitation-created': 'Created a sign-up invitation',
    'admin:invitation-revoked': 'Revoked a sign-up invitation',
    'app:enrolled': 'Enrolled an application',
    'app:updated': 'Application updated',
    'app:update-pending': 'Application update awaiting approval',
    'app:update-approved': 'Approved an application update',
    'app:update-declined': 'Declined an application update',
    'app:revoked': 'Revoked an application',
    'app:consented': 'Allowed an application',
    'app:consent-denied': 'Denied an application',
    'app:reordered': 'Reordered the applications',
    'app:installed': 'Installed an application',
    'app:uninstalled': 'Uninstalled an application',
    'entity:shared': 'Shared',
    'entity:unshared': 'Stopped sharing',
    'storage:file-uploaded': 'Uploaded a file',
    'storage:file-deleted': 'Deleted a file',
    'contacts:contact-created': 'Created a contact',
    'contacts:contact-deleted': 'Deleted a contact',
    'drive:file-uploaded': 'Uploaded a file',
    'drive:item-deleted': 'Deleted from the drive',
    'drive:item-copied': 'Copied in the drive',
  },
};
