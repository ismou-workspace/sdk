import {
  AccountMenu,
  AppFrame,
  AppIcon,
  type AppSwitcherEntry,
  type AssistantDockStatus,
  AssistantFab,
  AssistantPanel,
  Badge,
  ChatComposer,
  ChatReply,
  ColorDot,
  EmptyState,
  EntityAvatar,
  FileTypeIcon,
  IconMark,
  Mascot,
  PageHeader,
  type PaletteColor,
  SearchPalette,
  type SearchPaletteFilter,
  type SearchPaletteGroup,
  type SearchPaletteItem,
  SidebarNav,
  SidebarNavItem,
  SidebarNavSection,
  Stack,
  Text,
} from '@ismou-workspace/ui';
import type { AppBrand } from '@ismou-workspace/ui/brand';
import {
  ArrowElbowDownLeftIcon,
  CalendarDotsIcon,
  ChatCircleIcon,
  ChatsCircleIcon,
  ClockIcon,
  FileIcon,
  FileTextIcon,
  FolderIcon,
  FolderSimpleIcon,
  GearSixIcon,
  HardDrivesIcon,
  ImageIcon,
  LockIcon,
  PaletteIcon,
  PlusIcon,
  SquaresFourIcon,
  StarIcon,
  TagIcon,
  TrashIcon,
  UserCircleIcon,
  UsersIcon,
} from '@phosphor-icons/react';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

/*
 * A preview of the frame and the search palette, as each app will look, on sample data: no core,
 * no server. Switch apps with the app's name at the top of the sidebar (`?app=`).
 */

type PreviewApp =
  | 'account'
  | 'drive'
  | 'contacts'
  | 'calendar'
  | 'admin'
  | 'artemis'
  | 'office'
  | 'google';

interface Thing {
  id: string;
  kind: string;
  title: string;
  details?: string[];
  badge?: React.ReactNode;
  media: React.ReactNode;
}

interface AppPreview {
  name: string;
  brand: AppBrand;
  primary: PaletteColor;
  nav: Array<{ label: string; icon: React.ReactNode }>;
  /** The kinds results are grouped by, in order; none: the app has no search. */
  kinds?: Array<{ id: string; label: string; icon: React.ReactNode }>;
  things?: Thing[];
  /** What the palette shows before anything is typed. */
  recent?: { label: string; ids: string[] };
  seeAll?: boolean;
}

const quietMark = (icon: React.ReactNode) => <IconMark>{icon}</IconMark>;
const dotMark = (color: PaletteColor) => (
  <IconMark>
    <ColorDot color={color} />
  </IconMark>
);
const person = (id: string) => <EntityAvatar name={id} size={40} />;

const APPS: Record<PreviewApp, AppPreview> = {
  account: {
    name: 'Account',
    brand: 'account',
    primary: 'blue',
    nav: [
      { label: 'Profile', icon: <UserCircleIcon /> },
      { label: 'Security', icon: <LockIcon /> },
      { label: 'Appearance', icon: <PaletteIcon /> },
    ],
  },
  drive: {
    name: 'Drive',
    brand: 'drive',
    primary: 'violet',
    nav: [
      { label: 'My drive', icon: <HardDrivesIcon /> },
      { label: 'Shared with me', icon: <UsersIcon /> },
      { label: 'Recent', icon: <ClockIcon /> },
      { label: 'Starred', icon: <StarIcon /> },
      { label: 'Trash', icon: <TrashIcon /> },
    ],
    kinds: [
      { id: 'folders', label: 'Folders', icon: <FolderSimpleIcon /> },
      { id: 'documents', label: 'Documents', icon: <FileTextIcon /> },
      { id: 'pictures', label: 'Pictures & videos', icon: <ImageIcon /> },
      { id: 'other', label: 'Other files', icon: <FileIcon /> },
    ],
    things: [
      {
        id: 'f1',
        kind: 'folders',
        title: 'Widgets',
        details: ['My drive', 'Edited 12 min ago'],
        media: <FileTypeIcon kind="folder" />,
      },
      {
        id: 'f2',
        kind: 'folders',
        title: 'Widget launch 2027',
        details: ['My drive › Projects', 'Edited yesterday'],
        media: <FileTypeIcon kind="folder" />,
      },
      {
        id: 'f3',
        kind: 'folders',
        title: 'Invoices',
        details: ['My drive', 'Edited 3 Dec'],
        media: <FileTypeIcon kind="folder" />,
      },
      {
        id: 'd1',
        kind: 'documents',
        title: 'Widget présentation.pptx',
        details: ['Widgets', '5.31 MB', 'Edited 12 min ago'],
        media: <FileTypeIcon kind="file" name="Widget présentation.pptx" />,
      },
      {
        id: 'd2',
        kind: 'documents',
        title: 'Widget items.docx',
        details: ['Widgets', '84 KB', 'Edited 9 Apr'],
        media: <FileTypeIcon kind="file" name="Widget items.docx" />,
      },
      {
        id: 'd3',
        kind: 'documents',
        title: 'Budget 2027.xlsx',
        details: ['Invoices', '1.2 MB', 'Edited 2 Dec'],
        badge: <Badge variant="subtle">Shared</Badge>,
        media: <FileTypeIcon kind="file" name="Budget 2027.xlsx" />,
      },
      {
        id: 'd4',
        kind: 'documents',
        title: 'Contract — Widgets SA.pdf',
        details: ['Invoices', '412 KB', 'Edited 28 Nov'],
        media: <FileTypeIcon kind="file" name="Contract.pdf" />,
      },
      {
        id: 'p1',
        kind: 'pictures',
        title: 'Widget prototype.jpg',
        details: ['Widgets', '3.4 MB', 'Edited 1 Dec'],
        media: <FileTypeIcon kind="file" name="Widget prototype.jpg" contentType="image/jpeg" />,
      },
      {
        id: 'p2',
        kind: 'pictures',
        title: 'Team offsite.mp4',
        details: ['My drive', '182 MB', 'Edited 14 Oct'],
        media: <FileTypeIcon kind="file" name="Team offsite.mp4" contentType="video/mp4" />,
      },
      {
        id: 'o1',
        kind: 'other',
        title: 'widgets-assets.zip',
        details: ['Widgets', '26 MB', 'Edited 30 Nov'],
        media: <FileTypeIcon kind="file" name="widgets-assets.zip" />,
      },
    ],
    recent: { label: 'Recent', ids: ['d1', 'f1', 'd3', 'p1'] },
    seeAll: true,
  },
  contacts: {
    name: 'Contacts',
    brand: 'contacts',
    primary: 'orange',
    nav: [
      { label: 'All contacts', icon: <UsersIcon /> },
      { label: 'Favourites', icon: <StarIcon /> },
      { label: 'Clients', icon: <TagIcon /> },
    ],
    kinds: [
      { id: 'contacts', label: 'Contacts', icon: <UsersIcon /> },
      { id: 'labels', label: 'Labels', icon: <TagIcon /> },
    ],
    things: [
      {
        id: 'c1',
        kind: 'contacts',
        title: 'Wida Johnson',
        details: ['wida.johnson@example.com', 'Widgets SA'],
        media: person('c1'),
      },
      {
        id: 'c2',
        kind: 'contacts',
        title: 'Michael Widdison',
        details: ['m.widdison@example.com', '+33 6 12 34 56 78'],
        media: person('c2'),
      },
      {
        id: 'c3',
        kind: 'contacts',
        title: 'Widad Thompson',
        details: ['widad@example.org', 'Acme'],
        media: person('c3'),
      },
      {
        id: 'c4',
        kind: 'contacts',
        title: 'Ada Lovelace',
        details: ['ada@example.com', 'Analytical Engines'],
        media: person('c4'),
      },
      {
        id: 'c5',
        kind: 'contacts',
        title: 'Élodie Dupont',
        details: ['elodie.dupont@example.fr', 'Widgets SA'],
        media: person('c5'),
      },
      {
        id: 'l1',
        kind: 'labels',
        title: 'Widgets team',
        details: ['8 contacts'],
        media: dotMark('green'),
      },
      {
        id: 'l2',
        kind: 'labels',
        title: 'Clients',
        details: ['24 contacts'],
        media: dotMark('orange'),
      },
    ],
    recent: { label: 'Recent', ids: ['c4', 'c1', 'c5'] },
    seeAll: true,
  },
  calendar: {
    name: 'Calendar',
    brand: 'calendar',
    primary: 'green',
    nav: [
      { label: 'Work', icon: <ColorDot color="cyan" /> },
      { label: 'Family', icon: <ColorDot color="orange" /> },
      { label: 'Holidays', icon: <ColorDot color="green" /> },
    ],
    kinds: [
      { id: 'upcoming', label: 'Upcoming', icon: <CalendarDotsIcon /> },
      { id: 'past', label: 'Past', icon: <ClockIcon /> },
      { id: 'calendars', label: 'Calendars', icon: <SquaresFourIcon /> },
    ],
    things: [
      {
        id: 'e1',
        kind: 'upcoming',
        title: 'Widget launch review',
        details: ['Tue 9 Dec, 10:00 – 11:00', 'Work', 'Room Ada'],
        media: dotMark('cyan'),
      },
      {
        id: 'e2',
        kind: 'upcoming',
        title: 'Weekly widgets sync',
        details: ['Every Monday · next Mon 8 Dec, 09:30', 'Work'],
        media: dotMark('cyan'),
      },
      {
        id: 'e3',
        kind: 'upcoming',
        title: 'Dentist',
        details: ['Fri 12 Dec, 17:15', 'Family'],
        media: dotMark('orange'),
      },
      {
        id: 'e4',
        kind: 'past',
        title: 'Widget prototype demo',
        details: ['Mon 1 Dec, 14:00 – 15:00', 'Work'],
        media: dotMark('cyan'),
      },
      {
        id: 'e5',
        kind: 'past',
        title: 'Widgets kickoff',
        details: ['Thu 2 Oct, 09:00', 'Work', 'Lyon office'],
        media: dotMark('cyan'),
      },
      {
        id: 'k1',
        kind: 'calendars',
        title: 'Work',
        details: ['42 events'],
        media: dotMark('cyan'),
      },
    ],
    recent: { label: 'Upcoming', ids: ['e2', 'e1', 'e3'] },
    seeAll: true,
  },
  admin: {
    name: 'Admin',
    brand: 'admin',
    primary: 'blue',
    nav: [
      { label: 'Accounts', icon: <UsersIcon /> },
      { label: 'Applications', icon: <SquaresFourIcon /> },
      { label: 'Marketplace', icon: <PlusIcon /> },
      { label: 'Settings', icon: <GearSixIcon /> },
    ],
    kinds: [
      { id: 'apps', label: 'Applications', icon: <SquaresFourIcon /> },
      { id: 'accounts', label: 'Accounts', icon: <UsersIcon /> },
    ],
    things: [
      {
        id: 'a1',
        kind: 'apps',
        title: 'Drive',
        details: ['Enrolled', '0.4.2'],
        media: <AppIcon brand="drive" size="md" />,
      },
      {
        id: 'a2',
        kind: 'apps',
        title: 'Contacts',
        details: ['Enrolled', '0.4.0'],
        media: <AppIcon brand="contacts" size="md" />,
      },
      {
        id: 'a3',
        kind: 'apps',
        title: 'Calendar',
        details: ['Enrolled', '0.3.1'],
        media: <AppIcon brand="calendar" size="md" />,
      },
      {
        id: 'a4',
        kind: 'apps',
        title: 'Artemis',
        details: ['Enrolled', '0.1.1'],
        media: <AppIcon brand="artemis" size="md" />,
      },
      {
        id: 'a5',
        kind: 'apps',
        title: 'Office',
        details: ['Update available', '0.2.0'],
        badge: <Badge variant="warning">Update</Badge>,
        media: <AppIcon brand="office" size="md" />,
      },
      {
        id: 'u1',
        kind: 'accounts',
        title: 'Ada Lovelace',
        details: ['ada@example.com'],
        badge: <Badge variant="subtle">Administrator</Badge>,
        media: person('u1'),
      },
      {
        id: 'u2',
        kind: 'accounts',
        title: 'Wida Johnson',
        details: ['wida@example.com'],
        media: person('u2'),
      },
      {
        id: 'u3',
        kind: 'accounts',
        title: 'Draft Widdison',
        details: ['draft@example.com'],
        badge: <Badge variant="danger">Suspended</Badge>,
        media: person('u3'),
      },
    ],
    recent: { label: 'Applications', ids: ['a1', 'a2', 'a3', 'a4', 'a5'] },
  },
  artemis: {
    name: 'Artemis',
    brand: 'artemis',
    primary: 'pink',
    nav: [
      { label: 'New conversation', icon: <PlusIcon /> },
      { label: 'Projects', icon: <FolderIcon /> },
      { label: 'Plan the widget launch', icon: <ChatCircleIcon /> },
      { label: 'Recipe for tonight', icon: <ChatCircleIcon /> },
    ],
    kinds: [
      { id: 'conversations', label: 'Conversations', icon: <ChatsCircleIcon /> },
      { id: 'messages', label: 'Messages', icon: <ChatCircleIcon /> },
    ],
    things: [
      {
        id: 'v1',
        kind: 'conversations',
        title: 'Plan the widget launch',
        details: ['Widgets', '12 min ago'],
        media: quietMark(<ChatCircleIcon />),
      },
      {
        id: 'v2',
        kind: 'conversations',
        title: 'Widget pricing ideas',
        details: ['Yesterday'],
        media: quietMark(<ChatCircleIcon />),
      },
      {
        id: 'v3',
        kind: 'conversations',
        title: 'Recipe for tonight',
        details: ['3 Dec'],
        media: quietMark(<ChatCircleIcon />),
      },
      {
        id: 'm1',
        kind: 'messages',
        title: 'Plan the widget launch',
        details: ['“…the widget launch should land before the holidays, so…”', '12 min ago'],
        media: <Mascot size={40} followPointer={false} />,
      },
      {
        id: 'm2',
        kind: 'messages',
        title: 'Widget pricing ideas',
        details: ['“Can you compare three widget price points?”', 'Yesterday'],
        media: person('me'),
      },
    ],
    recent: { label: 'Recent', ids: ['v1', 'v2', 'v3'] },
  },
  office: {
    name: 'Office',
    brand: 'office',
    primary: 'yellow',
    nav: [
      { label: 'Office', icon: <FileTextIcon /> },
      { label: 'Settings', icon: <GearSixIcon /> },
    ],
  },
  google: {
    name: 'Google',
    brand: 'google',
    primary: 'violet',
    nav: [
      { label: 'Connections', icon: <UsersIcon /> },
      { label: 'Settings', icon: <GearSixIcon /> },
    ],
  },
};

/**
 * The launcher's order, as the core builds it: Account, the listed apps, then under "Show more"
 * those seldom opened themselves (Office, the Google bridge), and Admin last.
 */
const ORDER: PreviewApp[] = [
  'account',
  'drive',
  'contacts',
  'calendar',
  'artemis',
  'office',
  'google',
  'admin',
];

function currentApp(): PreviewApp {
  const app = new URLSearchParams(window.location.search).get('app');
  return app && app in APPS ? (app as PreviewApp) : 'drive';
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function matches(thing: Thing, query: string): boolean {
  const haystack = fold([thing.title, ...(thing.details ?? [])].join(' '));
  return fold(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

/** The apps offering the assistant at their bottom: not the assistant itself, nor the others. */
const WITH_ASSISTANT: readonly PreviewApp[] = ['drive', 'contacts', 'calendar'];

type AssistantPreset = 'ready' | 'answer' | 'loading' | 'unreachable' | 'external';

const ASSISTANT_PRESETS: readonly AssistantPreset[] = [
  'ready',
  'answer',
  'loading',
  'unreachable',
  'external',
];

const PREVIEW_ANSWER =
  'Your week holds three events: the design review on Tuesday, lunch with Ada on Wednesday and the release on Friday.';

/**
 * The assistant over this app, as the platform draws it: its floating button, and the panel it
 * opens with the composer, answering a question after a moment in a card. `?assistant=answer`
 * opens the panel with an answer, `loading` and `unreachable` hold the button in those states,
 * `external` makes it a link.
 */
function PreviewAssistant() {
  const [preset] = useState<AssistantPreset>(() => {
    const value = new URLSearchParams(window.location.search).get('assistant');
    return ASSISTANT_PRESETS.find((candidate) => candidate === value) ?? 'ready';
  });
  const [status] = useState<AssistantDockStatus>(
    preset === 'loading' || preset === 'unreachable' ? preset : 'ready',
  );
  const [open, setOpen] = useState(preset === 'answer');
  const [value, setValue] = useState('');
  const [running, setRunning] = useState(false);
  const [answer, setAnswer] = useState(preset === 'answer' ? PREVIEW_ANSWER : '');

  // Answers after a moment, word by word, as a stream would.
  const ask = () => {
    setValue('');
    setAnswer('');
    setRunning(true);
    const words = PREVIEW_ANSWER.split(' ');
    words.forEach((_, index) => {
      setTimeout(
        () => {
          setAnswer(words.slice(0, index + 1).join(' '));
          if (index === words.length - 1) setRunning(false);
        },
        900 + index * 60,
      );
    });
  };

  const label =
    status === 'unreachable'
      ? 'Unable to reach Artemis'
      : status === 'loading'
        ? 'Loading Artemis'
        : 'Ask Artemis';
  const external = preset === 'external';

  return (
    <>
      <AssistantFab
        label={label}
        thinking={status === 'loading' || running}
        onClick={external ? undefined : () => setOpen(true)}
        href={external ? '?app=artemis' : undefined}
      />
      <AssistantPanel open={open} onClose={() => setOpen(false)} primary="pink">
        <Stack gap="sm">
          <ChatComposer
            value={value}
            onValueChange={setValue}
            onSubmit={ask}
            running={running}
            icon={<Mascot size={20} thinking={running} />}
            placeholder="Ask Artemis anything…"
            sendIcon={<ArrowElbowDownLeftIcon />}
          />
          {answer && (
            <ChatReply>
              <Text>{answer}</Text>
            </ChatReply>
          )}
        </Stack>
      </AssistantPanel>
    </>
  );
}

/** The app's search, on its sample data, answering after a short delay as a server would. */
function PreviewSearch({ app, onOpen }: { app: AppPreview; onOpen: (title: string) => void }) {
  // `?search=widget&filter=documents` opens the palette on that search (to share a state).
  const [preset] = useState(() => new URLSearchParams(window.location.search));
  const [query, setQuery] = useState(() => preset.get('search') ?? '');
  const [filter, setFilter] = useState<string | undefined>(() => preset.get('filter') ?? undefined);
  const [settled, setSettled] = useState(() => query.trim());
  useEffect(() => {
    if (!preset.has('search')) return;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
  }, [preset]);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const things = app.things ?? [];
  const kinds = app.kinds ?? [];
  const toItem = (thing: Thing): SearchPaletteItem => ({
    id: thing.id,
    title: thing.title,
    details: thing.details,
    badge: thing.badge,
    media: thing.media,
    onSelect: () => onOpen(thing.title),
  });

  let groups: SearchPaletteGroup[];
  let filters: SearchPaletteFilter[] | undefined;
  if (!settled) {
    const recent = app.recent;
    groups = recent
      ? [
          {
            id: 'recent',
            label: recent.label,
            items: recent.ids
              .map((id) => things.find((thing) => thing.id === id))
              .filter((thing): thing is Thing => thing !== undefined)
              .map(toItem),
          },
        ]
      : [];
  } else {
    const found = things.filter((thing) => matches(thing, settled));
    filters = kinds.map((kind) => ({
      ...kind,
      count: found.filter((thing) => thing.kind === kind.id).length,
    }));
    groups = kinds
      .filter((kind) => filter === undefined || kind.id === filter)
      .map((kind) => ({
        id: kind.id,
        label: kind.label,
        items: found
          .filter((thing) => thing.kind === kind.id)
          .slice(0, filter ? 50 : 5)
          .map(toItem),
      }));
  }

  return (
    <SearchPalette
      placeholder={`Search in ${app.name}`}
      query={query}
      onQueryChange={setQuery}
      groups={groups}
      filters={filters}
      filter={filter}
      onFilterChange={setFilter}
      loading={query.trim() !== settled}
      onSeeAll={app.seeAll ? (q) => onOpen(`All results for “${q}”`) : undefined}
    />
  );
}

function Preview() {
  const appId = currentApp();
  const app = APPS[appId];
  const [opened, setOpened] = useState<string>();
  const [active, setActive] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.primary = app.primary;
  }, [app.primary]);

  const apps: AppSwitcherEntry[] = ORDER.map((id) => ({
    id,
    name: APPS[id].name,
    href: `?app=${id}`,
    icon: <AppIcon brand={APPS[id].brand} size="lg" />,
    current: id === appId,
    more: id === 'office' || id === 'google' || id === 'admin',
  }));

  return (
    <>
      <AppFrame
        appIcon={<AppIcon brand={app.brand} />}
        appName={app.name}
        apps={apps}
        navigation={
          <SidebarNav>
            <SidebarNavSection>
              {app.nav.map((item, index) => (
                <SidebarNavItem
                  key={item.label}
                  icon={item.icon}
                  active={index === active}
                  onClick={() => setActive(index)}
                >
                  {item.label}
                </SidebarNavItem>
              ))}
            </SidebarNavSection>
          </SidebarNav>
        }
        search={app.kinds ? <PreviewSearch app={app} onOpen={setOpened} /> : undefined}
        account={
          <AccountMenu
            avatarSeed="preview-account"
            name="Ada Lovelace"
            email="ada@example.com"
            onSignOut={() => {}}
            manageAccountLink={<a href="#account" />}
          />
        }
      >
        <Stack gap="xl">
          <PageHeader
            title={app.nav[active]?.label ?? app.name}
            description="A preview of the frame and the search, on sample data."
          />
          {opened ? (
            <EmptyState
              icon={<FolderIcon />}
              title={`Opened: ${opened}`}
              description="In the app, the result opens where it lives: its folder, its detail, its date."
            />
          ) : (
            <Text muted>
              {app.kinds
                ? 'Open the search from the sidebar, or press Ctrl K (⌘K). Try “widget”, then the chips.'
                : 'This app has nothing to search: no search in its sidebar.'}{' '}
              Switch apps with the name at the top of the sidebar.
            </Text>
          )}
        </Stack>
      </AppFrame>
      {WITH_ASSISTANT.includes(appId) && <PreviewAssistant />}
    </>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Preview />
    </StrictMode>,
  );
}
