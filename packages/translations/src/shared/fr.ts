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
    words: { label: 'Lieux' },
    pageHead: { path: 'Chemin', clearSearch: 'Effacer la recherche' },
    bar: {
      placeholder: 'Chercher, ou demander à Artemis',
      search: 'Chercher ou demander',
      ask: 'Demander à Artemis',
      go: 'Aller',
      find: 'Chercher',
    },
    results: {
      label: 'Résultats',
      none: (query: string) => `Rien pour « ${query} »`,
      ask: (query: string) => `Demander à Artemis « ${query} »`,
      enter: 'Entrée',
      ctrlEnter: 'Ctrl + Entrée',
    },
    quickPanel: {
      label: 'Demander à Artemis',
      prompt: 'Que veux-tu en faire ?',
      looking: 'Je regarde…',
      stop: 'Arrêter',
      continue: 'Poursuivre avec Artemis',
    },
    launcher: {
      current: (app: string) => `${app}, changer d’app`,
      choose: 'Choisir une app',
      apps: 'Apps',
      more: 'Afficher plus',
      less: 'Afficher moins',
      version: (version: string) => `Ismou ${version}, à jour`,
    },
    account: {
      label: (name: string) => `Compte de ${name}`,
      appSettings: (app: string) => `Réglages de ${app}`,
      settings: 'Tous les réglages',
      sources: 'Sources',
      people: 'Administration',
      shortcuts: 'Raccourcis clavier',
      signOut: 'Se déconnecter',
      storage: 'Stockage',
    },
    shortcuts: { title: 'Raccourcis' },
    artemis: {
      name: 'Artemis',
      speak: 'Parler à Artemis',
      asleep: 'Artemis dort. Elle se réveillera quand son service répondra.',
    },
    originRows: {
      from: 'D’où ça vient',
      access: 'Votre accès',
      open: (place: string) => `Ouvrir dans ${place}`,
    },
    readOnly: {
      title: 'Accès en lecture seule',
      text: (source: string) =>
        `Faites vos changements dans ${source}, ou donnez à Ismou le droit de modifier.`,
      permissions: 'Autorisations',
    },
    attachment: { remove: (name: string) => `Retirer ${name}` },
    attachmentChips: {
      more: (count: number) =>
        count === 1 ? '1 autre pièce jointe' : `${count} autres pièces jointes`,
      downloadAll: 'Tout télécharger',
    },
    secretRow: {
      show: (label: string) => `Voir ${label}`,
      hide: (label: string) => `Cacher ${label}`,
      enlarge: (label: string) => `Voir ${label} en grand`,
      copy: (label: string) => `Copier ${label}`,
    },
    expiringCode: { left: (seconds: number) => `Encore ${seconds} secondes` },
    inlineAutofill: { open: 'Remplir avec Ismou Pass' },
    savePrompt: {
      title: 'Garder cet identifiant ?',
      vault: 'Coffre',
      save: 'Garder',
      later: 'Pas maintenant',
      never: 'Jamais ici',
    },
    browserPopup: { label: 'Ismou Pass' },
    extensionIcon: {
      name: 'Ismou Pass',
      logins: (count: number) =>
        `Ismou Pass : ${count} ${count === 1 ? 'identifiant' : 'identifiants'} ici`,
      locked: 'Ismou Pass : fermé',
    },
    extensionSetup: {
      title: 'Vous n’avez pas encore de coffre',
      steps: {
        password: { title: 'Choisir un mot de passe maître', text: 'Vous seul le connaissez.' },
        key: {
          title: 'Garder votre clé de secours',
          text: 'Le seul retour possible en cas d’oubli.',
        },
        back: { title: 'Revenir ici', text: 'Et ouvrir Pass dans ce navigateur.' },
      },
      create: 'Créer mon coffre',
    },
    field: { show: 'Voir le mot de passe', hide: 'Cacher le mot de passe', clear: 'Effacer' },
    strength: {
      tooShort: 'Trop court',
      easy: 'Facile',
      fair: 'Moyen',
      strong: 'Solide',
      veryStrong: 'Très solide',
    },
    stepper: { less: 'Moins', more: 'Plus' },
    codeField: { digit: (place: number, length: number) => `Chiffre ${place} sur ${length}` },
    typedField: { kind: 'Précision', name: 'Nom', value: 'Contenu', remove: 'Retirer ce champ' },
    editInPlace: { edit: (label: string) => `Modifier ${label}` },
    datePicker: { previousMonth: 'Mois précédent', nextMonth: 'Mois suivant', none: 'Pas de date' },
    periodNav: { previous: 'Avant', next: 'Après', today: 'Aujourd’hui' },
    swatches: {
      label: 'Couleur',
      names: {
        blue: 'Bleu',
        coral: 'Corail',
        mint: 'Menthe',
        butter: 'Beurre',
        peach: 'Pêche',
        lilac: 'Lilas',
        white: 'Blanc',
      },
    },
    photoPicker: {
      preview: 'Aperçu',
      drop: 'Déposez une image ici',
      choose: 'Choisir un fichier',
      face: 'Dessiner un visage',
      remove: 'Retirer la photo',
      limits: 'PNG, JPEG ou WebP, 5 Mo au plus',
      tooBig: 'Cette image dépasse 5 Mo.',
      wrongType: 'Seulement des images PNG, JPEG ou WebP.',
    },
    copyRecord: {
      copy: (part: string, title: string) => `Copier ${part} : ${title}`,
      copyLine: (label: string) => `Copier ${label}`,
      copied: 'Copié',
      found: 'Trouvé :',
      states: {
        inPlace: 'En place',
        improve: 'À améliorer',
        wrong: 'Valeur fausse',
        missing: 'Absent',
      },
      count: (found: number, total: number) => `${found} enregistrements trouvés sur ${total}`,
      open: (host: string) => `Ouvrir ${host}`,
    },
    rescueKey: { label: 'Clé de secours', saved: 'Je l’ai rangée en lieu sûr', next: 'Continuer' },
    avatarStack: {
      people: (names: string) => names,
    },
    menu: {
      search: 'Chercher',
    },
    filter: {
      remove: (name: string) => `Ne plus montrer seulement ${name}`,
    },
    display: {
      label: 'Affichage',
    },
    sourceFilter: {
      show: 'Montrer',
      everything: 'Tout',
      home: 'Sur votre serveur',
    },
    selection: {
      label: 'Sélection',
      selected: (count: number) => (count === 1 ? '1 choisie' : `${count} choisies`),
      askArtemis: 'Demander à Artemis',
      selectAll: 'Tout sélectionner',
    },
    dropBar: {
      label: 'Déposer dans',
    },
    reorder: {
      move: (name: string) => `Déplacer ${name}`,
      up: (name: string) => `Monter ${name}`,
      down: (name: string) => `Descendre ${name}`,
      pickedUp: (name: string) => `${name} est prise.`,
      at: (name: string, place: number, total: number) =>
        `${name} est à la place ${place} sur ${total}.`,
      dropped: (name: string, place: number, total: number) =>
        `${name} est posée à la place ${place} sur ${total}.`,
      cancelled: (name: string) => `Le déplacement de ${name} est annulé.`,
    },
    drop: {
      title: 'Déposez ici',
    },
    partialFailure: {
      title: (sources: string[]) =>
        sources.length === 1
          ? `${sources[0]} ne répond pas : il manque des choses`
          : `${sources.join(', ')} ne répondent pas : il manque des choses`,
      rest: 'Les vôtres sont là.',
    },
    pageState: {
      loading: { title: 'Un instant', text: 'La page arrive.' },
      notFound: {
        title: 'Rien trouvé',
        text: 'Essayez un mot plus court.',
        action: 'Tout montrer',
      },
      gone: {
        title: 'Ce n’est plus là',
        text: 'C’est supprimé, ou on ne le partage plus avec vous.',
        action: 'Revenir',
      },
      pageNotFound: {
        title: 'Page introuvable',
        text: 'Le lien est peut-être périmé ou incomplet.',
        action: 'Revenir',
      },
      forbidden: {
        title: 'Vous n’avez pas accès',
        text: 'Demandez à un administrateur de vous donner accès.',
        action: 'Revenir',
      },
      broken: {
        title: 'Un problème est survenu',
        text: 'Rien n’est perdu. Rechargez la page pour continuer.',
        action: 'Recharger',
      },
      sessionOver: {
        title: 'Vous êtes déconnecté',
        text: 'Reconnectez-vous pour reprendre là où vous en étiez.',
        action: 'Se connecter',
      },
    },
    signIn: {
      step: (step: number, total: number) => `Étape ${step} sur ${total}`,
    },
    upload: {
      files: (count: number) => (count === 1 ? '1 fichier' : `${count} fichiers`),
    },
    importTracker: {
      running: (done: number, total: number) => `${done} sur ${total}`,
      done: (count: number) => (count === 1 ? '1 fichier importé' : `${count} fichiers importés`),
      failed: (count: number) =>
        count === 1 ? '1 fichier en échec' : `${count} fichiers en échec`,
      doneOne: 'Importé',
      failedOne: 'En échec',
    },
    steps: {
      done: 'fait',
      running: 'en cours',
      todo: 'à venir',
      failed: 'raté',
    },
    inlineReply: {
      reply: 'Répondre',
      send: 'Envoyer',
      bigger: 'Plus grand',
    },
    delivery: {
      late: 'En retard :',
      failed: 'Pas arrivé :',
      lateTitle: 'L’envoi a du retard',
      failedTitle: 'Ce mail n’est pas arrivé',
    },
    trashHead: {
      kept: (days: number) => `Gardé ${days} jours, puis supprimé pour de bon.`,
      empty: 'Vider la corbeille',
      question: 'Vider la corbeille ?',
      consequence: 'Tout ce qu’elle contient est supprimé pour de bon. C’est définitif.',
    },
    searchFacets: {
      quoted: (query: string) => `« ${query} »`,
      stop: (query: string) => `Ne plus chercher : ${query}`,
      families: 'Genre',
    },
    directory: {
      copyNumber: (name: string, number: string) => `Copier le numéro de ${name} : ${number}`,
      copied: 'Copié',
      write: (name: string, address: string) => `Écrire à ${name} : ${address}`,
    },
    personPage: {
      photo: (name: string) => `La photo de ${name}`,
      copy: (what: string) => `Copier : ${what}`,
      edit: (what: string) => `Modifier : ${what}`,
      changePhoto: 'Changer la photo',
    },
    editLine: {
      save: 'Enregistrer',
      remove: 'Retirer',
      custom: 'Personnalisé…',
      customKind: 'Type personnalisé',
      saving: 'Enregistrement…',
      hint: 'Entrée pour enregistrer, Échap pour annuler',
      hintLines: 'Ctrl Entrée pour enregistrer, Échap pour annuler',
    },
    timeGrid: {
      label: 'Les heures',
      created: 'Nouvel événement',
    },
    createMenu: {
      withYourApps: 'Avec vos apps',
    },
    player: {
      play: 'Lire',
      pause: 'Mettre en pause',
      position: 'Où on en est',
    },
    permission: {
      new: 'Nouveau',
    },
    consent: {
      title: (app: string) => `${app} voudrait votre accord`,
      accept: 'Accepter',
      deny: 'Refuser',
    },
    appWarnings: {
      none: 'Rien d’inhabituel dans cette app.',
    },
    updateReview: {
      title: (app: string) => `${app} demande plus de droits`,
      approve: 'Accepter',
      decline: 'Refuser',
      meanwhile: (app: string) => `En attendant, ${app} garde ses droits actuels.`,
    },
    composer: {
      label: 'Écrire à Artemis',
      attach: 'Joindre un fichier ou une chose',
      dictate: 'Dicter',
      stop: 'Arrêter',
      send: 'Envoyer',
    },
    dictation: {
      cancel: 'Annuler la dictée',
      keep: 'Garder les mots',
      send: 'Envoyer',
      writing: 'J’écris vos mots',
    },
    uploads: {
      sending: 'Envoi',
      remove: (name: string) => `Retirer ${name}`,
    },
    thread: {
      label: 'Conversation',
      latest: 'Au dernier message',
    },
    conversations: {
      title: 'Conversations',
      search: 'Un mot, un nom',
      new: 'Nouvelle conversation',
      waiting: 'Une nouvelle réponse',
    },
    editMessage: {
      label: 'Votre message',
      send: 'Envoyer',
    },
    branchPager: {
      position: (index: number, count: number) => `${index} sur ${count}`,
    },
    confirmation: {
      refuse: 'Refuser',
      allowAll: 'Autoriser tous les changements jusqu’à la fin de cette réponse',
      always: (gesture: string) => `Toujours autoriser : ${gesture}`,
      ends: {
        done: 'Autorisé',
        all: 'Tous les changements autorisés pour cette réponse',
        always: 'Toujours autorisé désormais',
        refused: 'Refusé',
        unanswered: 'Pas de réponse, donc rien n’a changé',
        failed: 'Ce n’est pas parti. Rien n’a changé.',
        edited: 'Vous avez repris le brouillon',
        superseded: 'Vous avez écrit autre chose, donc rien n’a changé',
      },
    },
    actionTrace: {
      see: 'Voir',
      undone: 'annulé',
    },
    contextGauge: {
      paused: 'En pause',
      label: (weight: string) => `Poids de la conversation : ${weight}`,
    },
    richBlock: {
      failed: 'Le schéma n’a pas pu être dessiné',
      written: 'Voici sa source.',
      drawing: 'Le dessin arrive',
      diagram: 'Dessin',
    },
    imageAnswer: {
      others: (count: number) => `+${count} autres`,
      openPage: 'Ouvrir la page',
      gone: 'Cette image n’est plus disponible',
      goneText: 'La page d’où elle vient existe peut-être encore.',
      more: (name: string, count: number) => `${name}, et ${count} de plus`,
    },
    event: { pending: 'À répondre', declined: 'Refusé' },
    guest: {
      'needs-action': 'En attente',
      accepted: 'A accepté',
      tentative: 'Peut-être',
      declined: 'A refusé',
      remove: (name: string) => `Retirer ${name}`,
    },
    editor: {
      formatting: 'Mise en forme',
      highlight: 'Surligner',
      highlightIn: (colour) => `Surligner en ${colour.toLowerCase()}`,
      noHighlight: 'Sans surlignage',
      insert: 'Insérer un bloc',
      noBlock: 'Aucun bloc ne correspond',
      families: { text: 'Texte', lists: 'Listes', insert: 'Insérer' },
      block: 'Glisser pour déplacer ce bloc, ou appuyer pour les options',
      writing: (name) => `Curseur de ${name}`,
      versions: 'Versions',
      noVersion: 'Pas encore de version. Une version est gardée à chaque modification.',
      versionsFailed: 'Impossible de charger les versions',
      nothingLost: 'Rien n’est perdu.',
      addItem: 'Ajouter une ligne',
      done: (item) => `Fait : ${item}`,
      move: (item) => `Déplacer ${item}`,
    },
    pdfPages: {
      page: (page, count) => `Page ${page} sur ${count}`,
      failed: 'Impossible d’afficher ce PDF',
    },
    monthGrid: {
      more: (count: number) => `${count} de plus`,
      day: (day: string, moments: string[]) =>
        moments.length ? `${day} : ${moments.join(', ')}` : day,
    },
    shareDialog: {
      inheritedAbove: 'Par ce qui le contient',
      searchFailed: 'Impossible de rechercher',
      loadFailed: 'Impossible de charger les personnes ayant accès',
      saveFailed: 'Impossible d’enregistrer la modification',
      searchLabel: 'Un nom, une adresse',
      noOneElse: 'Personne d’autre ne correspond.',
      matchingPeople: 'Personnes correspondantes',
      addPerson: (name: string) => `Ajouter ${name}`,
      accessOf: (name: string, level: string) => `Accès de ${name} : ${level}`,
      inherited: (from: string) => `Par « ${from} »`,
      owner: 'Propriétaire',
      mixed: 'Mélange',
      leave: 'Quitter',
      leaveQuestion: 'Quitter ?',
      leaveConsequence:
        'Vous n’y aurez plus accès. Seule une personne qui le partage peut vous rajouter.',
      removeAccess: 'Retirer l’accès',
      peopleWithAccess: 'Qui a accès',
      loadingPeople: 'Chargement des personnes ayant accès',
    },
    viewer: {
      preview: 'Aperçu',
      position: (index: number, count: number) => `${index} sur ${count}`,
    },
  },
  platform: {
    state: {
      loading: { title: 'Un instant', text: (app: string) => `Chargement de ${app}…` },
      notResponding: {
        title: (app: string) => `${app} ne répond pas`,
        text: 'Votre serveur redémarre peut-être. Cette page réessaie d’elle-même.',
      },
      waiting: {
        title: (app: string) => `${app} attend une approbation`,
        text: 'L’application tourne, mais n’a pas encore été acceptée dans Ismou. Toute personne qui gère les applications peut l’accepter. Cette page se rafraîchit d’elle-même.',
        action: 'Accepter l’application',
      },
      signedOut: {
        title: 'Vous êtes déconnecté',
        text: 'Reconnectez-vous pour reprendre où vous en étiez.',
        action: 'Se connecter',
      },
      noAccess: {
        title: 'Vous n’avez pas accès',
        text: 'Demandez l’accès à un administrateur.',
      },
      notFound: {
        title: 'Page introuvable',
        text: 'Le lien est peut-être ancien ou incomplet.',
      },
      broken: {
        title: 'Un problème est survenu',
        text: 'Votre travail est à l’abri. Rechargez la page pour continuer.',
      },
      partial: 'Le reste de la page est à jour.',
      reload: 'Recharger',
      goBack: 'Revenir',
    },
    sources: {
      home: 'Sur votre serveur',
      moveTo: 'Déplacer vers',
      saveTo: 'Enregistrer dans',
      notResponding: (source: string) =>
        `${source} ne répond pas : ce qui y est rangé manque. Tout le reste est là.`,
      moveChanged: 'Il a été déplacé ou supprimé entre-temps. Rien n’a bougé.',
      moveMismatch: 'La copie ne correspondait pas : rien n’a bougé.',
      moveLeftover: (source: string) => `Une copie est restée dans ${source}.`,
      moveCopied: 'Copié, mais l’original n’a pas pu être retiré : vous avez les deux.',
      sharesEnd: (count: number) =>
        count === 1
          ? 'Une personne n’y aura plus accès.'
          : `${count} personnes n’y auront plus accès.`,
    },
    settings: { unsupported: 'Il faut une version plus récente d’Ismou.' },
    undo: { failed: 'Impossible d’annuler' },
    offline: { away: 'Vous êtes hors ligne', back: 'De retour en ligne' },
    shortcuts: {
      everywhere: 'Partout',
      search: 'Chercher',
      ask: 'Demander à Artemis',
      add: 'Ajouter',
      goTo: (app: string) => `Aller à ${app}`,
      undo: 'Annuler la dernière action',
      help: 'Afficher cette liste',
    },
    redirectingToSignIn: 'Redirection vers la connexion',
    connectTitle: 'Connectez votre compte',
    connectDescription:
      'La connexion s’ouvre dans une nouvelle fenêtre. Cette page continue une fois connecté.',
    connect: 'Se connecter',
    bar: {
      unavailable: 'La recherche n’est pas disponible pour le moment',
      notResponding: 'Artemis ne répond pas',
      frameTitle: 'Recherche et Artemis',
    },
    account: {
      usage: (used: string, total: string) => `${used} sur ${total} utilisés sur votre serveur`,
    },
    share: {
      managersOnly: 'Seuls les gestionnaires peuvent changer cette liste.',
      limit: 'Vous ne pouvez pas donner plus de droits que vous n’en avez.',
      loadFailedHint: 'Le partage fonctionne quand même.',
      ownerGone: 'Compte supprimé',
      ownerGoneHint: 'Le compte du propriétaire n’existe plus',
    },
    entityPicker: {
      search: 'Rechercher',
      add: 'Ajouter',
      addCount: (count: number) => `Ajouter ${count}`,
      noResults: 'Aucun résultat.',
      empty: 'Rien pour l’instant.',
      failed: 'Impossible de les charger. Réessayez dans un instant.',
      unavailable: (names: string, count: number) =>
        `${names} ${count === 1 ? 'est injoignable' : 'sont injoignables'} pour le moment.`,
      untitled: 'Sans titre',
    },
  },
};
