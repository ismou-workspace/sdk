import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretUpDownIcon, ListIcon, XIcon } from '@phosphor-icons/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import * as React from 'react';
import { AppSwitcher, type AppSwitcherEntry } from '../components/app-switcher.tsx';
import { Button } from '../components/button.tsx';
import { DragDropProvider } from '../components/drag-and-drop.tsx';
import { Toaster } from '../components/toaster.tsx';
import { cn } from '../lib/cn.ts';
import { AppFrameSlotsContext } from './app-frame-context.ts';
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
  /** Pinned at the bottom of the sidebar, above the account (a notice, an upload's progress). */
  sidebarFooter?: React.ReactNode;
  /**
   * The platform's version, when the client knows it (the core's): named at the bottom of the
   * sidebar ("Ismou 0.5.3").
   */
  version?: string;
  /** The search across the app, under its name: a `SearchPalette`. */
  search?: React.ReactNode;
  /** The last line of the sidebar, typically an `AccountMenu`. */
  account?: React.ReactNode;
  /**
   * The platform's assistant, floating over the bottom of the panels, centred: an
   * `AssistantDock`. Floating elements of the panels (a `Fab`, a `SelectionBar`) and toasts
   * stand above it, and a scrolling panel's content ends past it (`--frame-clearance`).
   */
  assistant?: React.ReactNode;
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
}: Pick<AppFrameProps, 'appIcon' | 'appName' | 'apps' | 'brandLink'>) {
  const t = useSharedMessages().ui.appSwitcher;
  // Concentric with the icon: its 9px corner (`rounded-mark` of 32px) plus the 10px padding make
  // about the `rounded-md` (20px) of the switcher's hover.
  const className =
    'flex min-w-0 items-center gap-2.5 rounded-md p-2.5 font-medium text-xl text-foreground leading-none tracking-tight outline-none focus-ring *:data-[slot=app-icon]:size-8';
  const content = (
    <>
      {appIcon}
      {/* Optical alignment of the name with the icon. */}
      <span className="-mb-px truncate">{appName}</span>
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
            className={cn(
              className,
              'w-full transition-colors hover:bg-panel/60 data-[state=open]:bg-panel/60',
            )}
          >
            {content}
            <CaretUpDownIcon
              aria-hidden
              className="ml-auto size-3.5 shrink-0 text-muted-foreground"
            />
          </button>
        }
      />
    );
  }
  if (brandLink) {
    return React.cloneElement(brandLink, {
      className: cn(className, brandLink.props.className),
      children: content,
    });
  }
  return <span className={className}>{content}</span>;
}

/**
 * The application shell, on the page canvas: the sidebar (the app's name, opening the app
 * switcher; the search across the app; the navigation; the account at the bottom) and the
 * content in rounded panels beside it. The sidebar has no surface of its own: only the panels
 * do. Under the `md` breakpoint the sidebar collapses into a sheet, opened from a slim bar that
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
  search,
  account,
  assistant,
  layout = 'panel',
  children,
}: AppFrameProps) {
  const t = useSharedMessages().ui.appFrame;
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [assistantShown, setAssistantShown] = React.useState(false);
  const slots = React.useMemo(() => ({ setAssistantShown }), []);
  const docked = useDocked();

  const brand = <Brand appIcon={appIcon} appName={appName} apps={apps} brandLink={brandLink} />;
  const sidebarEnd = (
    <>
      {sidebarFooter && <div className="px-3 pt-3">{sidebarFooter}</div>}
      {account && (
        <div data-slot="app-frame-account" className="px-3 pt-3 pb-2">
          {account}
        </div>
      )}
      {/* The platform's version, when the client knows it (the core's). */}
      {version && (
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
          data-assistant={assistantShown || undefined}
          className="grid h-svh grid-cols-[minmax(0,1fr)] grid-rows-[3.5rem_minmax(0,1fr)] canvas-wash md:grid-cols-[15rem_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]"
        >
          {docked ? (
            <aside data-slot="app-frame-sidebar" className="hidden min-h-0 flex-col md:flex">
              {/* Its top edge level with the panels' (`p-2` of the main area), as the account's
                  bottom edge is level with theirs. */}
              <div data-slot="app-frame-brand" className="shrink-0 px-3 pt-2">
                {brand}
              </div>
              {search && (
                <div data-slot="app-frame-search" className="px-3 py-2">
                  {search}
                </div>
              )}
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-3">
                {navigation}
              </div>
              {sidebarEnd}
            </aside>
          ) : (
            <header
              data-slot="app-frame-bar"
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-3 md:hidden"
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
            </header>
          )}

          <main
            data-slot="app-frame-main"
            className="flex min-h-0 min-w-0 flex-col gap-2 p-2 md:pl-0"
          >
            <div
              data-slot="app-frame-panels"
              className="relative flex min-h-0 min-w-0 flex-1 gap-2"
            >
              {layout === 'panel' ? (
                <Panel scroll className="flex-1">
                  <div className="w-full max-w-6xl px-(--frame-gutter) py-8">{children}</div>
                </Panel>
              ) : (
                children
              )}
              {assistant && (
                // Over the panels, letting the pointer through around the assistant. What it
                // draws leaves room for its shadows (`AssistantSurface`): its bar ends 1rem above
                // the panels' bottom.
                <div
                  data-slot="app-frame-assistant"
                  className="pointer-events-none absolute inset-x-0 bottom-1 z-40 flex justify-center px-1 *:pointer-events-auto"
                >
                  <AppFrameSlotsContext.Provider value={slots}>
                    {assistant}
                  </AppFrameSlotsContext.Provider>
                </div>
              )}
            </div>
          </main>
        </div>
        <Toaster raised={assistantShown} />
      </DragDropProvider>
    </DocumentTitle>
  );
}
