import type { Dictionary } from '../dictionary.ts';

export const fr: Dictionary = {
  entities: {
    account: { singular: 'Utilisateur', plural: 'Utilisateurs' },
    app: { singular: 'Application', plural: 'Applications' },
  },
  permissionNamespaces: {
    account: 'Profil',
    admin: 'Administration',
    directory: 'Annuaire',
  },
  permissions: {
    'account:read': {
      label: 'Voir le profil',
      description: "Lire le nom et l'adresse e-mail du compte.",
    },
    'account:write': {
      label: 'Modifier le profil',
      description: 'Changer le nom et les informations de profil du compte.',
    },
    'admin:accounts:read': {
      label: 'Voir les utilisateurs',
      description: 'Lister tous les utilisateurs de la plateforme et leurs permissions.',
    },
    'admin:accounts:write': {
      label: 'Gérer les utilisateurs',
      description: "Modifier les permissions de n'importe quel utilisateur.",
    },
    'admin:apps:read': {
      label: 'Voir les applications',
      description: "Lister les applications enrôlées et ce qu'elles peuvent faire.",
    },
    'admin:apps:write': {
      label: 'Gérer les applications',
      description: 'Enrôler de nouvelles applications et révoquer les existantes.',
    },
    'admin:logs:read': {
      label: "Voir les journaux d'activité",
      description: 'Consulter qui a fait quoi sur la plateforme, et depuis quelle application.',
    },
    'directory:read': {
      label: 'Trouver des utilisateurs',
      description: "Chercher d'autres utilisateurs par nom ou e-mail, pour partager avec eux.",
    },
  },
  anyTypePermissions: {
    heading: 'Tous les types',
    read: {
      label: 'Voir les éléments de tout type',
      description:
        'Trouver et lire ce que gardent les applications : fichiers, événements, contacts et le reste.',
    },
    write: {
      label: 'Modifier les éléments de tout type',
      description: 'Créer, modifier et supprimer ce que gardent les applications.',
    },
    share: {
      label: 'Partager les éléments de tout type',
      description: 'Partager avec d’autres utilisateurs ce que gardent les applications.',
    },
    other: (name) => ({
      label: `« ${name} » sur les éléments de tout type`,
      description: `Ce que « ${name} » permet, sur les éléments de toutes les applications.`,
    }),
  },
  shareLevels: {
    reader: { label: 'Lecteur', description: 'Peut consulter' },
    writer: { label: 'Rédacteur', description: 'Peut consulter et modifier' },
    manager: { label: 'Gestionnaire', description: 'Peut modifier et partager' },
    custom: { label: 'Personnalisé', description: 'Certaines permissions' },
    owner: { label: 'Propriétaire', description: 'Accès complet' },
  },
  activityActions: {
    'account:registered': 'Inscription',
    'account:signed-in': 'Connexion',
    'account:sign-in-failed': 'Échec de connexion',
    'account:signed-out': 'Déconnexion',
    'account:profile-updated': 'Profil modifié',
    'account:password-changed': 'Mot de passe changé',
    'account:deleted': 'Compte supprimé',
    'admin:permissions-changed': 'Permissions modifiées',
    'admin:repository-added': 'Dépôt d’applications ajouté',
    'admin:repository-updated': 'Dépôt d’applications modifié',
    'admin:repository-removed': 'Dépôt d’applications retiré',
    'admin:marketplace-updated': 'Réglages de la boutique modifiés',
    'admin:sign-up-updated': 'Inscriptions ouvertes ou fermées',
    'admin:invitation-created': 'Invitation à s’inscrire créée',
    'admin:invitation-revoked': 'Invitation à s’inscrire révoquée',
    'app:enrolled': 'Application enrôlée',
    'app:updated': 'Application mise à jour',
    'app:update-pending': 'Mise à jour d’application en attente d’approbation',
    'app:update-approved': 'Mise à jour d’application approuvée',
    'app:update-declined': 'Mise à jour d’application refusée',
    'app:revoked': 'Application révoquée',
    'app:consented': 'Application autorisée',
    'app:consent-denied': 'Application refusée',
    'app:reordered': 'Applications réordonnées',
    'app:installed': 'Application installée',
    'app:uninstalled': 'Application désinstallée',
    'entity:shared': 'A partagé',
    'entity:unshared': 'A cessé de partager',
    'storage:file-uploaded': 'Fichier envoyé',
    'storage:file-deleted': 'Fichier supprimé',
    'contacts:contact-created': 'Contact créé',
    'contacts:contact-deleted': 'Contact supprimé',
    'drive:file-uploaded': 'Fichier envoyé sur le drive',
    'drive:item-deleted': 'Supprimé du drive',
    'drive:item-copied': 'Copié dans le drive',
  },
};
