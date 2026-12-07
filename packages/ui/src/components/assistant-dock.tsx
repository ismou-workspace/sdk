import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowSquareOutIcon, PlugsIcon, XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { AppLogo } from '../brand/app-logo.tsx';
import { useAssistantShown } from '../layout/app-frame-context.ts';
import { EmptyState } from '../layout/empty-state.tsx';
import { PANEL_SURFACE_CLASS_NAME } from '../layout/panel.tsx';
import { useDocked } from '../layout/use-docked.ts';
import { cn } from '../lib/cn.ts';
import { isModShortcut, modShortcutAria } from '../lib/keyboard.ts';
import { Button } from './button.tsx';
import { Sheet, SheetContent, SheetHeader } from './sheet.tsx';
import { ShortcutHint } from './shortcut-hint.tsx';
import { Spinner } from './spinner.tsx';

/** The letter of the dock's shortcut, with ⌘ or Ctrl: J. */
export const ASSISTANT_DOCK_SHORTCUT = 'j';

/**
 * Where the assistant's page stands: not asked for yet, loading, answering, or not answering
 * (it failed to load, or never said it was ready).
 */
export type AssistantDockStatus = 'idle' | 'loading' | 'ready' | 'unreachable';

export interface AssistantDockProps {
  /** The assistant's name: "Ask Artemis". */
  name: string;
  /** Where its icon is served. */
  iconUrl: string;
  open: boolean;
  /** The bar, Escape, the close button and ⌘J / Ctrl J open and close it. */
  onOpenChange: (open: boolean) => void;
  /** The assistant on a page of its own, in a new tab ("Open in Artemis"). */
  openUrl: string;
  /**
   * The assistant lives on another site, where its page can't be framed: the bar is a link
   * opening it in a new tab, and there is no panel.
   */
  external?: boolean;
  /** The bar is hovered or focused, or the dock opens: time to load what the panel holds. */
  onIntent?: () => void;
  status?: AssistantDockStatus;
  /** Loads the assistant's page again, once it did not answer. */
  onRetry?: () => void;
  /**
   * What the panel holds: the frame of the assistant's page. Mounted once and kept while the
   * dock is closed, so the conversation stays as it is.
   */
  children?: React.ReactNode;
  className?: string;
}

/** What the panel can focus first: the frame, or a control. */
const FOCUSABLE = 'iframe, button, [href], input, textarea, [tabindex]:not([tabindex="-1"])';

/** What the panel shows over the frame while it loads, or once it failed. */
function DockBody({
  name,
  status,
  onRetry,
  children,
  ref,
}: Pick<AssistantDockProps, 'name' | 'status' | 'onRetry' | 'children'> & {
  ref: React.Ref<HTMLDivElement>;
}) {
  const t = useSharedMessages();
  const m = t.ui.assistantDock;
  return (
    <div
      ref={ref}
      data-slot="assistant-dock-body"
      // The frame it holds fills it, unframed.
      className="relative min-h-0 flex-1 [&>iframe]:block [&>iframe]:size-full [&>iframe]:border-0"
    >
      {children}
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-panel">
          <Spinner aria-label={m.loading(name)} className="size-6" />
        </div>
      )}
      {status === 'unreachable' && (
        <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-panel">
          <EmptyState
            variant="plain"
            icon={<PlugsIcon />}
            title={m.unreachableTitle(name)}
            description={m.unreachableDescription}
            action={
              onRetry && (
                <Button variant="outline" onClick={onRetry}>
                  {t.common.retry}
                </Button>
              )
            }
          />
        </div>
      )}
    </div>
  );
}

/**
 * The platform's assistant, offered at the bottom of an app (`AppFrame`'s `assistant`): a slim
 * bar under the panels, "Ask Artemis", which opens a floating panel rising from it. The panel is
 * no dialog: the page stays usable beside it, so what the assistant does there is seen as it
 * happens. Under the `md` breakpoint, the panel is a full-height sheet. Escape and ⌘J / Ctrl J
 * close it; focus goes back to the bar.
 */
export function AssistantDock({
  name,
  iconUrl,
  open,
  onOpenChange,
  openUrl,
  external = false,
  onIntent,
  status = 'idle',
  onRetry,
  children,
  className,
}: AssistantDockProps) {
  const m = useSharedMessages().ui.assistantDock;
  const docked = useDocked();
  const panelId = React.useId();
  const bar = React.useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  useAssistantShown();

  const latest = React.useRef({ open, onOpenChange, onIntent, external, openUrl });
  latest.current = { open, onOpenChange, onIntent, external, openUrl };

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isModShortcut(event, ASSISTANT_DOCK_SHORTCUT)) return;
      event.preventDefault();
      const current = latest.current;
      if (current.external) {
        window.open(current.openUrl, '_blank', 'noopener');
        return;
      }
      if (!current.open) current.onIntent?.();
      current.onOpenChange(!current.open);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Opened, the focus moves into the panel: its frame, what stands for it, or the panel itself.
  React.useEffect(() => {
    if (!open || external) return;
    const frame = requestAnimationFrame(() => {
      const panel = body.current?.closest<HTMLElement>('[tabindex="-1"]');
      (body.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panel)?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, external]);

  // Closed, the focus goes back to the bar it came from.
  const wasOpen = React.useRef(open);
  React.useEffect(() => {
    if (wasOpen.current && !open) bar.current?.focus();
    wasOpen.current = open;
  }, [open]);

  const barClassName = cn(
    PANEL_SURFACE_CLASS_NAME,
    'flex h-12 w-full min-w-0 items-center gap-3 px-4 text-left text-muted-foreground text-sm outline-none transition-colors hover:text-foreground focus-ring',
  );
  const barContent = (
    <>
      <AppLogo src={iconUrl} name={name} size="xs" />
      <span className="min-w-0 flex-1 truncate">{m.ask(name)}</span>
      <ShortcutHint letter={ASSISTANT_DOCK_SHORTCUT} />
    </>
  );
  const openInLink = (
    <a href={openUrl} target="_blank" rel="noopener noreferrer">
      <ArrowSquareOutIcon />
      {m.openIn(name)}
    </a>
  );

  return (
    <div data-slot="assistant-dock" className={cn('relative shrink-0', className)}>
      {external ? (
        <a
          ref={bar}
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-slot="assistant-dock-bar"
          aria-keyshortcuts={modShortcutAria(ASSISTANT_DOCK_SHORTCUT)}
          className={barClassName}
        >
          {barContent}
        </a>
      ) : (
        <button
          ref={bar}
          type="button"
          data-slot="assistant-dock-bar"
          aria-expanded={open}
          aria-controls={panelId}
          aria-keyshortcuts={modShortcutAria(ASSISTANT_DOCK_SHORTCUT)}
          onPointerEnter={onIntent}
          onFocus={onIntent}
          onClick={() => {
            if (!open) onIntent?.();
            onOpenChange(!open);
          }}
          className={barClassName}
        >
          {barContent}
        </button>
      )}

      {!external &&
        (docked ? (
          <section
            id={panelId}
            data-slot="assistant-dock-panel"
            aria-label={m.label(name)}
            hidden={!open}
            tabIndex={-1}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              onOpenChange(false);
            }}
            className={cn(
              PANEL_SURFACE_CLASS_NAME,
              // Floating above the page: a deeper shadow than the panels it covers.
              'fade-in-0 slide-in-from-bottom-2 absolute inset-x-0 bottom-14 z-40 mx-auto flex h-(--assistant-panel-height) w-full max-w-3xl animate-in flex-col overflow-hidden border shadow-2xl outline-none shadow-foreground/15 duration-200',
            )}
          >
            <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
              <AppLogo src={iconUrl} name={name} size="xs" />
              <h2 className="min-w-0 flex-1 truncate font-semibold text-sm">{name}</h2>
              <Button variant="ghost" size="sm" asChild>
                {openInLink}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={m.close}
                title={m.close}
                onClick={() => onOpenChange(false)}
                className="text-muted-foreground"
              >
                <XIcon />
              </Button>
            </header>
            <DockBody ref={body} name={name} status={status} onRetry={onRetry}>
              {children}
            </DockBody>
          </section>
        ) : (
          <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
            <SheetContent
              id={panelId}
              keepMounted
              size="lg"
              aria-label={m.label(name)}
              // The page beside it stays as it is: only its own buttons, Escape and the shortcut
              // close it.
              onInteractOutside={(event) => event.preventDefault()}
              // The dock puts the focus in its frame itself.
              onOpenAutoFocus={(event) => event.preventDefault()}
              className="gap-0"
            >
              <SheetHeader
                title={name}
                description={
                  <Button variant="link" size="sm" asChild className="h-auto px-0">
                    {openInLink}
                  </Button>
                }
              />
              <DockBody ref={body} name={name} status={status} onRetry={onRetry}>
                {children}
              </DockBody>
            </SheetContent>
          </Sheet>
        ))}
    </div>
  );
}
