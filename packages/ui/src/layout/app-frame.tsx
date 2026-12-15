import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretUpDownIcon, ListIcon, SidebarSimpleIcon, XIcon } from '@phosphor-icons/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import * as React from 'react';
import { AppSwitcher, type AppSwitcherEntry } from '../components/app-switcher.tsx';
import { Button } from '../components/button.tsx';
import { DragDropProvider } from '../components/drag-and-drop.tsx';
import { Toaster } from '../components/toaster.tsx';
import { cn } from '../lib/cn.ts';
import { isModShortcut, modShortcutAria } from '../lib/keyboard.ts';
import { MainActionPlacementContext, SidebarCollapsedContext } from './app-frame-context.ts';
import { DocumentTitle } from './document-title.tsx';
import { Panel } from './panel.tsx';
import { useDocked } from './use-docked.ts';

export interface AppFrameProps {
  /** The app's logo, e.g. `<CoreAppIcon />`: drawn at `size-9`, balanced with the `text-2xl` name. */
  appIcon: React.ReactNode;
  /** The app's name, printed next to its icon at the top of the sidebar. */
  appName: string;
  /**
   * The apps the account can open (the launcher's): the app's name at the top of the sidebar
   * then opens the app switcher. Without them, the name is a link home (`brandLink`).
   */
  apps?: readonly AppSwitcherEntry[];
  /**
   * Makes the brand a link home when there is no switcher: pass an empty link element (the
   * router's `<Link to="/" />`); it receives the icon and the name as children.
   */
  brandLink?: React.ReactElement<{ className?: string; children?: React.ReactNode }>;
  /** The sidebar's content, typically a `SidebarNav`. */
  navigation: React.ReactNode;
  /**
   * The page shown, e.g. the router's path: when it changes, the page enters (see `pageDirection`).
   * Left out, pages change without motion.
   */
  pageKey?: string;
  /**
   * Which way the page enters: `forward` (default, a link followed) from the right, `back` (the
   * history's back) from the left.
   */
  pageDirection?: 'forward' | 'back';
  /** Pinned at the bottom of the sidebar, above the account (a notice, an upload's progress). */
  sidebarFooter?: React.ReactNode;
  /**
   * The platform's version, when the client knows it (the core's): named at the bottom of the
   * sidebar ("Ismou 0.5.3").
   */
  version?: string;
  /**
   * The app's main action, the same on every page ("New contact", "Compose"): a `MainAction`,
   * possibly inside a `DropdownMenuTrigger asChild`. It heads the sidebar, under the app's name
   * (its icon alone in the collapsed rail), and ends the bar of narrow screens.
   */
  action?: React.ReactNode;
  /** The search across the app, under its main action: a `SearchPalette`. */
  search?: React.ReactNode;
  /** The last line of the sidebar, typically an `AccountMenu`. */
  account?: React.ReactNode;
  /**
   * - `panel` (default): the page sits in one full-width `Panel`, padded by the frame gutter,
   *   and scrolls inside it.
   * - `panels`: the page lays out its own `Panel`s side by side (a list, then a detail), each
   *   owning its scrolling and its padding (start text at `px-(--frame-gutter)`).
   */
  layout?: 'panel' | 'panels';
  children: React.ReactNode;
}

function Brand({
  appIcon,
  appName,
  apps,
  brandLink,
  collapsed = false,
}: Pick<AppFrameProps, 'appIcon' | 'appName' | 'apps' | 'brandLink'> & {
  /** In the collapsed rail: the icon alone, the name kept as its accessible name and tooltip. */
  collapsed?: boolean;
}) {
  const t = useSharedMessages().ui.appSwitcher;
  // Concentric with the icon: its 9px corner (`rounded-mark` of 32px) plus the 10px padding make
  // about the `rounded-md` (20px) of the switcher's hover.
  const className =
    'flex min-w-0 items-center gap-2.5 rounded-md p-2.5 font-medium text-xl text-foreground leading-none tracking-tight outline-none focus-ring *:data-[slot=app-icon]:size-8';
  const content = (
    <>
      {appIcon}
      {/* Optical alignment of the name with the icon. */}
      <span className={collapsed ? 'sr-only' : '-mb-px truncate'}>{appName}</span>
    </>
  );
  if (apps && apps.length > 0) {
    return (
      <AppSwitcher
        apps={apps}
        trigger={
          <button
            type="button"
            data-slot="app-frame-switcher"
            aria-label={t.switchFrom(appName)}
            title={collapsed ? appName : undefined}
            className={cn(
              className,
              'w-full transition-colors hover:bg-panel/60 data-[state=open]:bg-panel/60',
            )}
          >
            {content}
            {!collapsed && (
              <CaretUpDownIcon
                aria-hidden
                className="ml-auto size-3.5 shrink-0 text-muted-foreground"
              />
            )}
          </button>
        }
      />
    );
  }
  if (brandLink) {
    return React.cloneElement(brandLink as React.ReactElement<BrandLinkProps>, {
      className: cn(className, brandLink.props.className),
      title: collapsed ? appName : undefined,
      children: content,
    });
  }
  return (
    <span className={className} title={collapsed ? appName : undefined}>
      {content}
    </span>
  );
}

type BrandLinkProps = { className?: string; title?: string; children?: React.ReactNode };

/** Where the folding of the sidebar is kept: the same for every app of the origin. */
const COLLAPSED_STORAGE_KEY = 'ismou.sidebar.collapsed';

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function storeCollapsed(collapsed: boolean): void {
  try {
    window.localStorage.setItem(COLLAPSED_STORAGE_KEY, String(collapsed));
  } catch {
    // Storage refused (private browsing, quota): the folding lasts for the page only.
  }
}

/** Whether a key press goes to something typed into, where ⌘B / Ctrl B means bold. */
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest('input, textarea, select') !== null)
  );
}

/**
 * The application shell, on the page canvas: the sidebar (the app's name, opening the app
 * switcher; the search across the app; the navigation; the account at the bottom) and the
 * content in rounded panels beside it. The app's main action (`action`) heads the sidebar. The
 * sidebar folds into a rail of icons (its button beside the name, or ⌘B / Ctrl B), remembered
 * across visits. The sidebar has no surface of its own: only the panels do. Under the `md` breakpoint the sidebar collapses into a sheet, opened from a slim bar that
 * also holds the search. Inside the panels, content starts at one horizontal gutter
 * (`--frame-gutter`).
 */
export function AppFrame({
  appIcon,
  appName,
  apps,
  brandLink,
  navigation,
  sidebarFooter,
  version,
  action,
  search,
  account,
  pageKey,
  pageDirection = 'forward',
  layout = 'panel',
  children,
}: AppFrameProps) {
  const t = useSharedMessages().ui.appFrame;
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const docked = useDocked();
  const sidebarId = React.useId();
  const [storedCollapsed, setStoredCollapsed] = React.useState(readCollapsed);
  // Only the docked sidebar folds: the sheet of narrow screens is always whole.
  const collapsed = docked && storedCollapsed;
  const toggleCollapsed = React.useCallback(() => {
    setStoredCollapsed((current) => {
      storeCollapsed(!current);
      return !current;
    });
  }, []);

  React.useEffect(() => {
    if (!docked) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !isModShortcut(event, 'b') || isTyping(event.target)) return;
      event.preventDefault();
      toggleCollapsed();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docked, toggleCollapsed]);

  const brand = (
    <Brand
      appIcon={appIcon}
      appName={appName}
      apps={apps}
      brandLink={brandLink}
      collapsed={collapsed}
    />
  );
  const sidebarEnd = (
    <>
      {/* Kept in the rail too: a settings button pinned here stays reachable when folded. */}
      {sidebarFooter && (
        <div className={cn('px-3 pt-3', collapsed && 'flex justify-center')}>{sidebarFooter}</div>
      )}
      {account && (
        <div
          data-slot="app-frame-account"
          className={cn('px-3 pt-3 pb-2', collapsed && 'flex justify-center')}
        >
          {account}
        </div>
      )}
      {/* The platform's version, when the client knows it (the core's). */}
      {version && !collapsed && (
        <p data-slot="app-frame-credit" className="px-5 pb-2 text-muted-foreground/60 text-xs">
          {t.release(version)}
        </p>
      )}
    </>
  );

  // Every app can drag its entities and show toasts, and is named in the browser tab: the frame
  // provides all three.
  return (
    <DocumentTitle appName={appName}>
      <DragDropProvider>
        <div
          data-slot="app-frame"
          data-sidebar-collapsed={collapsed || undefined}
          className={cn(
            // Folding the sidebar slides its column, at the pace of the sliding selection.
            'grid h-svh grid-cols-[minmax(0,1fr)] grid-rows-[3.5rem_minmax(0,1fr)] canvas-wash transition-all duration-300 ease-out motion-reduce:transition-none md:grid-rows-[minmax(0,1fr)]',
            // The rail: the brand's icon and its padding between the sidebar's. The docked sidebar
            // is 17.5rem (280px), wide enough for the agents' rows (it was 15rem, 240px).
            collapsed
              ? 'md:grid-cols-[4.75rem_minmax(0,1fr)]'
              : 'md:grid-cols-[17.5rem_minmax(0,1fr)]',
          )}
        >
          {docked ? (
            <SidebarCollapsedContext.Provider value={collapsed}>
              <aside
                id={sidebarId}
                data-slot="app-frame-sidebar"
                className="hidden min-h-0 min-w-0 flex-col md:flex"
              >
                {/* Its top edge level with the panels' (`p-2` of the main area), as the account's
                    bottom edge is level with theirs. The button folding the sidebar ends the
                    brand's line, under the icon in the rail. */}
                <div
                  data-slot="app-frame-brand"
                  className={cn(
                    'flex shrink-0 gap-1 px-3 pt-2',
                    collapsed ? 'flex-col items-center' : 'items-center',
                  )}
                >
                  <div className={cn('flex min-w-0', !collapsed && 'flex-1 *:flex-1')}>{brand}</div>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-slot="app-frame-collapse"
                    aria-label={collapsed ? t.expandSidebar : t.collapseSidebar}
                    title={collapsed ? t.expandSidebar : t.collapseSidebar}
                    aria-expanded={!collapsed}
                    aria-controls={sidebarId}
                    aria-keyshortcuts={modShortcutAria('b')}
                    onClick={toggleCollapsed}
                    className="text-muted-foreground"
                  >
                    <SidebarSimpleIcon />
                  </Button>
                </div>
                {action && (
                  <div
                    data-slot="app-frame-action"
                    className={cn('flex px-3 pt-2', collapsed && 'justify-center')}
                  >
                    <MainActionPlacementContext.Provider value={collapsed ? 'icon' : 'sidebar'}>
                      {action}
                    </MainActionPlacementContext.Provider>
                  </div>
                )}
                {search && (
                  <div
                    data-slot="app-frame-search"
                    className={cn('px-3 py-2', collapsed && 'flex justify-center')}
                  >
                    {search}
                  </div>
                )}
                <div
                  className={cn(
                    'flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-3',
                    collapsed && 'overflow-x-hidden',
                  )}
                >
                  {navigation}
                </div>
                {sidebarEnd}
              </aside>
            </SidebarCollapsedContext.Provider>
          ) : (
            <header
              data-slot="app-frame-bar"
              className={cn(
                'grid items-center gap-3 px-3 md:hidden',
                action ? 'grid-cols-[auto_minmax(0,1fr)_auto]' : 'grid-cols-[auto_minmax(0,1fr)]',
              )}
            >
              <div className="flex items-center gap-2">
                <DialogPrimitive.Root open={sheetOpen} onOpenChange={setSheetOpen}>
                  <DialogPrimitive.Trigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t.openNavigation}
                      className="text-muted-foreground"
                    >
                      <ListIcon className="size-5" />
                    </Button>
                  </DialogPrimitive.Trigger>
                  <DialogPrimitive.Portal>
                    <DialogPrimitive.Overlay className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-foreground/20 backdrop-blur-xs data-[state=closed]:animate-out data-[state=open]:animate-in md:hidden" />
                    <DialogPrimitive.Content
                      aria-describedby={undefined}
                      onClick={(event) => {
                        // Following a link inside the sheet closes it.
                        if ((event.target as Element).closest('a')) setSheetOpen(false);
                      }}
                      className="data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-background shadow-xl outline-none duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in md:hidden"
                    >
                      <DialogPrimitive.Title className="sr-only">
                        {t.navigation}
                      </DialogPrimitive.Title>
                      <div className="flex h-16 shrink-0 items-center justify-between gap-2 px-4">
                        {brand}
                        <DialogPrimitive.Close asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t.closeNavigation}
                            className="text-muted-foreground"
                          >
                            <XIcon />
                          </Button>
                        </DialogPrimitive.Close>
                      </div>
                      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-3">
                        {navigation}
                      </div>
                      {sidebarEnd}
                    </DialogPrimitive.Content>
                  </DialogPrimitive.Portal>
                </DialogPrimitive.Root>
                <span className="flex" aria-hidden>
                  {appIcon}
                </span>
              </div>
              <div className="flex min-w-0 justify-start">{search}</div>
              {/* No sidebar to head: the main action ends the bar, its icon alone. */}
              {action && (
                <MainActionPlacementContext.Provider value="icon">
                  {action}
                </MainActionPlacementContext.Provider>
              )}
            </header>
          )}

          <main
            data-slot="app-frame-main"
            className="flex min-h-0 min-w-0 flex-col gap-2 p-2 md:pl-0"
          >
            <div data-slot="app-frame-panels" className="flex min-h-0 min-w-0 flex-1 gap-2">
              {(() => {
                const page =
                  layout === 'panel' ? (
                    <Panel scroll className="flex-1">
                      <div className="w-full max-w-6xl px-(--frame-gutter) py-8">{children}</div>
                    </Panel>
                  ) : (
                    children
                  );
                if (pageKey === undefined) return page;
                // A new page enters from its side: keyed, so each page plays it once.
                return (
                  <div
                    key={pageKey}
                    data-slot="app-frame-page"
                    className={cn(
                      'flex min-h-0 min-w-0 flex-1 gap-2',
                      pageDirection === 'back'
                        ? 'motion-safe:animate-page-back'
                        : 'motion-safe:animate-page-forward',
                    )}
                  >
                    {page}
                  </div>
                );
              })()}
            </div>
          </main>
        </div>
        <Toaster />
      </DragDropProvider>
    </DocumentTitle>
  );
}
