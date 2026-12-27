/**
 * The texts every app shares, in English, the source of every other language: the actions
 * apps repeat (`common`), the design system's own (`ui`, by component) and the platform's
 * (`platform`: what `@ismou-workspace/app-react` shows around an app). An app's own texts live in the
 * app (`web/src/translations`), merged over these by `createMessagesHook`.
 */
export const sharedEn = {
  common: {
    add: 'Add',
    back: 'Back',
    cancel: 'Cancel',
    close: 'Close',
    copy: 'Copy',
    create: 'Create',
    delete: 'Delete',
    done: 'Done',
    download: 'Download',
    edit: 'Edit',
    loading: 'Loading',
    more: 'More',
    move: 'Move',
    next: 'Next',
    open: 'Open',
    previous: 'Previous',
    remove: 'Remove',
    rename: 'Rename',
    retry: 'Try again',
    save: 'Save',
    search: 'Search',
    share: 'Share',
    undo: 'Undo',
    you: 'You',
    or: 'or',
    moreActions: 'More actions',
    actionsFor: (name: string) => `Actions for ${name}`,
    select: (name: string) => `Select ${name}`,
  },
  ui: {
    accountMenu: {
      label: 'Account menu',
      manageAccount: 'Manage account',
      signOut: 'Sign out',
    },
    appFrame: {
      /** The platform's version, at the bottom of the sidebar. */
      release: (version: string) => `Ismou ${version}`,
      navigation: 'Navigation',
      openNavigation: 'Open navigation',
      closeNavigation: 'Close navigation',
      /** The button folding the sidebar into a rail of icons, and back (⌘B / Ctrl B). */
      collapseSidebar: 'Collapse sidebar',
      expandSidebar: 'Expand sidebar',
    },
    appSwitcher: {
      label: 'Apps',
      /** The platform's name, at the top of the app switcher. */
      platform: 'Ismou Workspace',
      /** The app's name in the sidebar, which opens the switcher. */
      switchFrom: (appName: string) => `${appName}, switch app`,
      showMore: 'Show more',
      showLess: 'Show less',
    },
    avatarPicker: {
      title: 'Profile picture',
      description: 'Upload a photo, or let us draw a face for you.',
      uploadSection: 'Upload a photo',
      choosePhoto: 'Choose a photo',
      replacePhoto: 'Photo, drop another image to replace it',
      photo: 'Photo',
      removePhoto: 'Remove the photo',
      yourPick: 'Your pick',
      dropHere: 'Drop a photo here',
      dropItHere: 'Drop it here',
      /** "or browse your files", `link` highlighted: `before` and `after` surround it. */
      browse: { before: 'or ', link: 'browse your files', after: '' },
      limits: (formats: string, megabytes: string) => `${formats} · up to ${megabytes} MB`,
      tooLarge: (megabytes: string) => `Choose an image of ${megabytes} MB at most.`,
      tooMany: 'Choose a single image.',
      wrongType: (formats: string) => `Choose a ${formats} image.`,
      generateSection: 'Generate a face',
      generate: 'Generate a face',
      generatedFace: 'The generated face',
      removeGenerated: 'Remove the generated face',
      another: 'Another one',
    },
    assistantDock: {
      /** The button opening the assistant, and the link to it when it can't be framed. */
      ask: (name: string) => `Ask ${name}`,
      /** The frame of the assistant's page, as a region of the page. */
      label: (name: string) => `${name}, the assistant`,
      /** The title of the frame holding the assistant's page. */
      frameTitle: (name: string) => `${name}, the assistant`,
      /** The button, once the assistant does not answer. */
      unreachable: (name: string) => `Unable to reach ${name}`,
    },
    assistantPanel: {
      /** The panel's accessible name. */
      label: 'Assistant',
    },
    attachmentChip: {
      remove: (name: string) => `Remove ${name}`,
      uploading: (name: string) => `Uploading ${name}`,
    },
    branchPicker: {
      previous: 'Previous version',
      next: 'Next version',
      position: (index: number, count: number) => `Version ${index} of ${count}`,
    },
    chatComposer: {
      send: 'Send',
      stop: 'Stop',
      dictate: 'Dictate',
      cancelDictation: 'Cancel dictation',
      stopDictation: 'Stop dictation',
      sendDictation: 'Send what you said',
      recording: 'Recording',
      transcribing: 'Transcribing',
      working: 'Working…',
    },
    chatThread: {
      scrollToLatest: 'Scroll to the latest message',
      newContent: 'New messages: scroll to the latest',
    },
    monthGrid: {
      /** How many more things happen that day than the month shows. */
      more: (count: number) => `${count} more`,
    },
    inlineNote: {
      dismiss: 'Dismiss',
    },
    pictureStrip: {
      more: (count: number) => `${count} more`,
      openPage: 'Open its page',
    },
    codeBlock: {
      copied: 'Copied',
    },
    diagram: {
      failed: 'Unable to draw this diagram',
    },
    dateRange: {
      from: 'From',
      to: 'To',
      /** Between the two dates: "[from] to [to]". */
      separator: 'to',
    },
    /** The three parts of a date edited in place whose year may be left out (a birthday). */
    dateField: {
      day: 'Day',
      month: 'Month',
      /** The year's placeholder. */
      year: 'Year',
      /** The year's accessible name. */
      yearOptional: 'Year (optional)',
    },
    dragAndDrop: {
      /** The name of a dragged item that has none. */
      item: 'item',
      pickedUp: (item: string) => `Picked up ${item}.`,
      over: (item: string, target: string) => `${item} is over ${target}.`,
      notAccepted: (item: string, target: string) => `${item} can't be dropped on ${target}.`,
      droppedOn: (item: string, target: string) => `${item} was dropped on ${target}.`,
      dropped: (item: string) => `${item} was dropped.`,
      cancelled: (item: string) => `Dragging ${item} was cancelled.`,
    },
    miniMonth: {
      previousMonth: 'Previous month',
      nextMonth: 'Next month',
    },
    searchBox: {
      clear: 'Clear search',
    },
    searchPalette: {
      /** The sidebar's button opening the search, and the search's input. */
      search: 'Search',
      close: 'Close search',
      clear: 'Clear search',
      filters: 'Show results of',
      all: 'All',
      results: 'Results',
      searching: 'Searching',
      noResults: (query: string) => `No results for “${query}”`,
      seeAll: (query: string) => `See all results for “${query}”`,
      failed: 'The search failed. Try again in a moment.',
    },
    searchableOptions: {
      noMatch: 'No match.',
    },
    select: {
      /** A select's label before its choice: "Level: Errors only". */
      labelled: (label: string) => `${label}:`,
    },
    selectionBar: {
      label: 'Selection',
      clear: 'Clear selection',
    },
    shareDialog: {
      searchLabel: 'Add people by name or email',
      searchFailed: 'Unable to search',
      noOneElse: 'No one else matches.',
      matchingPeople: 'Matching people',
      addPerson: (name: string) => `Add ${name}`,
      accessOf: (name: string, level: string) => `Access of ${name}: ${level}`,
      leave: 'Leave',
      removeAccess: 'Remove access',
      peopleWithAccess: 'People with access',
      loadingPeople: 'Loading people with access',
      loadFailed: 'Unable to load who has access',
      ownerGone: "The owner's account no longer exists.",
      saveFailed: 'Unable to save the change',
    },
    sidebarNav: {
      label: 'Main',
    },
    sortableRowList: {
      /** The name of a row that has none. */
      row: 'the row',
      move: (row: string) => `Move ${row}`,
      moveRow: 'Move this row',
      pickedUp: (row: string) => `Picked up ${row}.`,
      at: (row: string, place: number, total: number) => `${row} is at place ${place} of ${total}.`,
      droppedAt: (row: string, place: number, total: number) =>
        `${row} dropped at place ${place} of ${total}.`,
      dropped: (row: string) => `${row} dropped.`,
      cancelled: (row: string) => `Moving ${row} was cancelled.`,
    },
    viewer: {
      preview: 'Preview',
    },
    retryMessage: {
      title: (service: string) => `Unable to reach ${service}`,
    },
    routeError: {
      notFoundTitle: 'Page not found',
      notFoundDescription: 'The page you are looking for does not exist.',
      errorTitle: 'Something went wrong',
      errorDescription: 'An unexpected error occurred. Reload the page to try again.',
    },
  },
  platform: {
    /** What could not be reached when the app's session can't be read. */
    application: 'the application',
    unenrolledTitle: 'This application is not enrolled yet',
    unenrolledDescription:
      'An administrator enrolls it from the platform’s administration, which reads its manifest here. If the platform cannot reach this address, paste the manifest below under Applications › Enroll. This page goes on by itself once it is done.',
    reviewEnrollment: 'Enroll it',
    redirectingToSignIn: 'Redirecting you to sign in',
    /** A page framed by another app, signed out: it signs in by popup. */
    connectTitle: 'Connect your account',
    connectDescription: 'Sign in opens in a new window. This page goes on once you are signed in.',
    connect: 'Connect',
    entityPicker: {
      search: 'Search',
      /** Its button: what it does with the entities picked. */
      add: 'Add',
      addCount: (count: number) => (count === 1 ? 'Add 1' : `Add ${count}`),
      noResults: 'Nothing matches.',
      empty: 'Nothing here yet.',
      failed: 'Unable to load them. Try again in a moment.',
      /** Some providers did not answer: "Google can't be reached right now." */
      unavailable: (names: string, _count: number) => `${names} can't be reached right now.`,
      untitled: 'Untitled',
    },
  },
};

export type SharedMessages = typeof sharedEn;
