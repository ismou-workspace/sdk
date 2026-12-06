import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ListIcon, XIcon } from '@phosphor-icons/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import * as React from 'react';
import { Button } from '../components/button.tsx';
import { DragDropProvider } from '../components/drag-and-drop.tsx';
import { Toaster } from '../components/toaster.tsx';
import { cn } from '../lib/cn.ts';
import { DocumentTitle } from './document-title.tsx';
import { Panel } from './panel.tsx';

export interface AppFrameProps {
  /** The app's logo, e.g. `<CoreAppIcon />`: drawn at `size-9`, balanced with the `text-2xl` name. */
  appIcon: React.ReactNode;
  /** The app's name, printed next to its icon in the top-left brand cell. */
  appName: string;
  /**
   * Makes the brand a link home: pass an empty link element (the router's `<Link to="/" />`);
   * it receives the icon and the name as children.
   */
  brandLink?: React.ReactElement<{ className?: string; children?: React.ReactNode }>;
  /** The sidebar's content, typically a `SidebarNav`. */
  navigation: React.ReactNode;
  /** Pinned at the bottom of the sidebar (secondary links...). */
  sidebarFooter?: React.ReactNode;
  /**
   * The platform's version, when the client knows it (the core's): the credit at the bottom of
   * the sidebar then names it ("Ismou 0.5.3") instead of "by Ismou".
   */
  version?: string;
  /** Centered in the topbar, typically a `SearchBox`. */
  search?: React.ReactNode;
  /** Right of the topbar, before the account (icon buttons...). */
  actions?: React.ReactNode;
  /** Far right of the topbar, typically an `AccountMenu`. */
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

/** Matches Tailwind's `md` breakpoint, where the sidebar is docked. */
const DOCKED_QUERY = '(min-width: 48rem)';

function subscribeDocked(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(DOCKED_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function isDocked(): boolean {
  return typeof window.matchMedia !== 'function' || window.matchMedia(DOCKED_QUERY).matches;
}

/**
 * Whether the sidebar is docked. The layout itself is pure CSS; this only avoids mounting the
 * brand twice (an icon passed in may be live, e.g. animated, and would run while hidden).
 */
function useDocked(): boolean {
  return React.useSyncExternalStore(subscribeDocked, isDocked, () => true);
}

function Brand({
  appIcon,
  appName,
  brandLink,
}: Pick<AppFrameProps, 'appIcon' | 'appName' | 'brandLink'>) {
  const className =
    'flex min-w-0 items-center gap-2.5 rounded-md font-semibold text-2xl text-foreground leading-none tracking-tight outline-none focus-ring *:data-[slot=app-icon]:size-9';
  const content = (
    <>
      {appIcon}
      {/* Optical alignment of the name with the icon. */}
      <span className="-mb-px truncate">{appName}</span>
    </>
  );
  if (brandLink) {
    return React.cloneElement(brandLink, {
      className: cn(className, brandLink.props.className),
      children: content,
    });
  }
  return <span className={className}>{content}</span>;
}

/**
 * The application shell, on the page canvas: the app's brand top-left with the sidebar below
 * it, the topbar (search, then the actions and the account) beside it, and the content in
 * rounded panels. The sidebar and the topbar have no surface of their own: only the panels do.
 * Under the `md` breakpoint the sidebar collapses into a sheet opened from the topbar.
 * The search lines up with the first panel, and looks like one (same surface, same radius);
 * inside the panels, content starts at one horizontal gutter (`--frame-gutter`).
 */
export function AppFrame({
  appIcon,
  appName,
  brandLink,
  navigation,
  sidebarFooter,
  version,
  search,
  actions,
  account,
  layout = 'panel',
  children,
}: AppFrameProps) {
  const t = useSharedMessages().ui.appFrame;
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const docked = useDocked();

  const sidebarContent = (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">{navigation}</div>
      {sidebarFooter && <div className="px-3 py-3">{sidebarFooter}</div>}
      {/* The platform's quiet signature, in every app. */}
      <p data-slot="app-frame-credit" className="px-4 pb-2 text-muted-foreground/60 text-xs">
        {version ? t.release(version) : t.credit}
      </p>
    </>
  );

  // Every app can drag its entities and show toasts, and is named in the browser tab: the frame
  // provides all three.
  return (
    <DocumentTitle appName={appName}>
      <DragDropProvider>
        <div
          data-slot="app-frame"
          className="grid h-svh grid-cols-[minmax(0,1fr)] grid-rows-[3.5rem_minmax(0,1fr)] canvas-wash md:grid-cols-[15rem_minmax(0,1fr)]"
        >
          <div data-slot="app-frame-brand" className="hidden items-center px-4 md:flex">
            {docked && <Brand appIcon={appIcon} appName={appName} brandLink={brandLink} />}
          </div>

          <header
            data-slot="app-frame-topbar"
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 md:grid-cols-[minmax(0,36rem)_1fr] md:gap-6 md:pr-(--frame-gutter) md:pl-0"
          >
            {!docked && (
              <div className="flex items-center gap-2 md:hidden">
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
                      <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-4">
                        <Brand appIcon={appIcon} appName={appName} brandLink={brandLink} />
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
                      {sidebarContent}
                    </DialogPrimitive.Content>
                  </DialogPrimitive.Portal>
                </DialogPrimitive.Root>
                <span className="flex" aria-hidden>
                  {appIcon}
                </span>
              </div>
            )}
            {/* Starts where the first panel starts: the search reads as a panel of its own. */}
            <div className="flex min-w-0 justify-start">{search}</div>
            <div className="flex items-center justify-end gap-4">
              {actions}
              {account}
            </div>
          </header>

          <aside data-slot="app-frame-sidebar" className="hidden min-h-0 flex-col md:flex">
            {docked && sidebarContent}
          </aside>

          <main data-slot="app-frame-main" className="flex min-h-0 min-w-0 gap-2 px-2 pb-2 md:pl-0">
            {layout === 'panel' ? (
              <Panel scroll className="flex-1">
                <div className="w-full max-w-6xl px-(--frame-gutter) py-8">{children}</div>
              </Panel>
            ) : (
              children
            )}
          </main>
        </div>
        <Toaster />
      </DragDropProvider>
    </DocumentTitle>
  );
}
