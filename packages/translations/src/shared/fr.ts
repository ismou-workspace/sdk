import type { Translation } from '../messages.ts';
import type { SharedMessages } from './en.ts';

/*
 * French interface typography: the apostrophe ’, and a no-break space ( ) before : ; ! ?
 */
export const sharedFr: Translation<SharedMessages> = {
  common: {
    add: 'Ajouter',
    back: 'Retour',
    cancel: 'Annuler',
    close: 'Fermer',
    copy: 'Copier',
    create: 'Créer',
    delete: 'Supprimer',
    done: 'Terminé',
    download: 'Télécharger',
    edit: 'Modifier',
    loading: 'Chargement',
    more: 'Plus',
    move: 'Déplacer',
    next: 'Suivant',
    open: 'Ouvrir',
    previous: 'Précédent',
    remove: 'Retirer',
    rename: 'Renommer',
    retry: 'Réessayer',
    save: 'Enregistrer',
    search: 'Rechercher',
    share: 'Partager',
    undo: 'Annuler',
    you: 'Vous',
    or: 'ou',
    moreActions: 'Plus d’actions',
    actionsFor: (name: string) => `Actions pour ${name}`,
    select: (name: string) => `Sélectionner ${name}`,
  },
  ui: {
    accountMenu: {
      label: 'Menu du compte',
      manageAccount: 'Gérer le compte',
      signOut: 'Se déconnecter',
    },
    appFrame: {
      credit: 'par Ismou',
      release: (version: string) => `Ismou ${version}`,
      navigation: 'Navigation',
      openNavigation: 'Ouvrir la navigation',
      closeNavigation: 'Fermer la navigation',
    },
    appSwitcher: {
      label: 'Applications',
      showMore: 'Afficher plus',
      showLess: 'Afficher moins',
    },
    avatarPicker: {
      title: 'Photo de profil',
      description: 'Importez une photo, ou laissez-nous vous dessiner un visage.',
      uploadSection: 'Importer une photo',
      choosePhoto: 'Choisir une photo',
      replacePhoto: 'Photo, déposez une autre image pour la remplacer',
      photo: 'Photo',
      removePhoto: 'Retirer la photo',
      yourPick: 'Votre choix',
      dropHere: 'Déposez une photo ici',
      dropItHere: 'Déposez-la ici',
      browse: { before: 'ou ', link: 'parcourez vos fichiers', after: '' },
      limits: (formats: string, megabytes: string) => `${formats} · jusqu’à ${megabytes} Mo`,
      tooLarge: (megabytes: string) => `Choisissez une image de ${megabytes} Mo au plus.`,
      tooMany: 'Choisissez une seule image.',
      wrongType: (formats: string) => `Choisissez une image ${formats}.`,
      generateSection: 'Générer un visage',
      generate: 'Générer un visage',
      generatedFace: 'Le visage généré',
      removeGenerated: 'Retirer le visage généré',
      another: 'Un autre',
    },
    attachmentChip: {
      remove: (name: string) => `Retirer ${name}`,
      uploading: (name: string) => `Envoi de ${name}`,
    },
    branchPicker: {
      previous: 'Version précédente',
      next: 'Version suivante',
      position: (index: number, count: number) => `Version ${index} sur ${count}`,
    },
    chatComposer: {
      send: 'Envoyer',
      stop: 'Arrêter',
      dictate: 'Dicter',
      cancelDictation: 'Annuler la dictée',
      stopDictation: 'Arrêter la dictée',
      sendDictation: 'Envoyer ce que vous avez dit',
      recording: 'Enregistrement',
      transcribing: 'Transcription',
    },
    chatThread: {
      scrollToLatest: 'Aller au dernier message',
    },
    inlineNote: {
      dismiss: 'Masquer',
    },
    pictureStrip: {
      more: (count: number) => `${count} de plus`,
      openPage: 'Ouvrir sa page',
    },
    codeBlock: {
      copied: 'Copié',
    },
    diagram: {
      failed: 'Impossible de dessiner ce diagramme',
    },
    dateRange: {
      from: 'Date de début',
      to: 'Date de fin',
      separator: 'au',
    },
    dragAndDrop: {
      item: 'l’élément',
      pickedUp: (item: string) => `Vous avez saisi ${item}.`,
      over: (item: string, target: string) => `Au-dessus de ${target} : ${item}.`,
      notAccepted: (item: string, target: string) => `Impossible de déposer ${item} sur ${target}.`,
      droppedOn: (item: string, target: string) => `Vous avez déposé ${item} sur ${target}.`,
      dropped: (item: string) => `Vous avez déposé ${item}.`,
      cancelled: (item: string) => `Déplacement de ${item} annulé.`,
    },
    miniMonth: {
      previousMonth: 'Mois précédent',
      nextMonth: 'Mois suivant',
    },
    searchBox: {
      clear: 'Effacer la recherche',
    },
    searchableOptions: {
      noMatch: 'Aucun résultat.',
    },
    select: {
      labelled: (label: string) => `${label} :`,
    },
    selectionBar: {
      label: 'Sélection',
      clear: 'Effacer la sélection',
    },
    shareDialog: {
      searchLabel: 'Ajouter des personnes par nom ou adresse e-mail',
      searchFailed: 'Impossible de rechercher',
      noOneElse: 'Personne d’autre ne correspond.',
      matchingPeople: 'Personnes correspondantes',
      addPerson: (name: string) => `Ajouter ${name}`,
      accessOf: (name: string, level: string) => `Accès de ${name} : ${level}`,
      leave: 'Quitter',
      removeAccess: 'Retirer l’accès',
      peopleWithAccess: 'Personnes ayant accès',
      loadingPeople: 'Chargement des personnes ayant accès',
      loadFailed: 'Impossible de charger les personnes ayant accès',
      ownerGone: 'Le compte du propriétaire n’existe plus.',
      saveFailed: 'Impossible d’enregistrer la modification',
    },
    sidebarNav: {
      label: 'Principale',
    },
    sortableRowList: {
      row: 'la ligne',
      move: (row: string) => `Déplacer ${row}`,
      moveRow: 'Déplacer cette ligne',
      pickedUp: (row: string) => `Vous avez saisi ${row}.`,
      at: (row: string, place: number, total: number) => `Position ${place} sur ${total} : ${row}.`,
      droppedAt: (row: string, place: number, total: number) =>
        `Vous avez déposé ${row} en position ${place} sur ${total}.`,
      dropped: (row: string) => `Vous avez déposé ${row}.`,
      cancelled: (row: string) => `Déplacement de ${row} annulé.`,
    },
    viewer: {
      preview: 'Aperçu',
    },
    retryMessage: {
      title: (service: string) => `Impossible de joindre ${service}`,
    },
    routeError: {
      notFoundTitle: 'Page introuvable',
      notFoundDescription: 'La page que vous cherchez n’existe pas.',
      errorTitle: 'Une erreur est survenue',
      errorDescription: 'Une erreur inattendue s’est produite. Rechargez la page pour réessayer.',
    },
  },
  platform: {
    application: 'l’application',
    unenrolledTitle: 'Cette application n’est pas encore enrôlée',
    unenrolledDescription:
      'Un administrateur l’enrôle depuis l’administration de la plateforme, qui lit son manifeste ici. Si la plateforme ne peut pas joindre cette adresse, collez le manifeste ci-dessous sous Applications › Enrôler. Cette page continue d’elle-même une fois que c’est fait.',
    reviewEnrollment: 'L’enrôler',
    redirectingToSignIn: 'Redirection vers la connexion',
  },
};
