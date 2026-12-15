import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { isModShortcut, modShortcutAria } from '../lib/keyboard.ts';
import { Mascot } from '../mascot/mascot.tsx';
import { ShortcutHint } from './shortcut-hint.tsx';
import { Tooltip } from './tooltip.tsx';

/** The letter of the assistant's shortcut, with ⌘ or Ctrl: J. */
export const ASSISTANT_DOCK_SHORTCUT = 'j';

/** Where the assistant's page stands: loading, answering, or not answering. */
export type AssistantDockStatus = 'loading' | 'ready' | 'unreachable';

// No disc behind the mascot: it floats bare, its soft shadow the only thing under it.
// Its appearing (a panel closed back into it) pops: a small spring, as the panel's opening.
const FAB_CLASS_NAME =
  'group fixed right-6 bottom-6 z-40 flex items-center justify-center rounded-xl outline-none transition-transform hover:scale-110 focus-ring motion-safe:animate-soft-in';

export interface AssistantFabProps {
  /** What the button does: the assistant's name to ask it, and the button's accessible name. */
  label: string;
  /** While the assistant is loading: the mascot thinks. */
  thinking?: boolean;
  onClick?: () => void;
  /** The button is a link opening this address in a new tab. */
  href?: string;
}

/**
 * The assistant's button, floating over the window: its mascot alone, in the platform's pink, in
 * the bottom-right corner. Its tooltip names it with the shortcut that opens it.
 */
export function AssistantFab({ label, thinking = false, onClick, href }: AssistantFabProps) {
  // It wiggles, playfully, when hovered (still under reduced motion).
  const mascot = (
    <span className="flex drop-shadow-lg motion-safe:group-hover:animate-happy-wiggle">
      <Mascot size={44} color="var(--pink)" thinking={thinking} />
    </span>
  );
  const button = href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      data-slot="assistant-fab"
      className={FAB_CLASS_NAME}
    >
      {mascot}
    </a>
  ) : (
    <button
      type="button"
      aria-label={label}
      aria-keyshortcuts={modShortcutAria(ASSISTANT_DOCK_SHORTCUT)}
      data-slot="assistant-fab"
      className={FAB_CLASS_NAME}
      onClick={onClick}
    >
      {mascot}
    </button>
  );
  return (
    <Tooltip
      label={
        <span className="flex items-center gap-2">
          {label}
          <ShortcutHint letter={ASSISTANT_DOCK_SHORTCUT} />
        </span>
      }
    >
      {button}
    </Tooltip>
  );
}

export interface AssistantDockProps {
  /** The assistant's name: "Artemis". */
  name: string;
  /** The assistant's own page: where it opens, in a new tab when `external`. */
  openUrl: string;
  /** The assistant lives on another site, where its page can't be framed: its button is a link. */
  external?: boolean;
  /** Its page is shown over the window, covering it. */
  open?: boolean;
  status?: AssistantDockStatus;
  /** The person asked for the assistant: its button, or ⌘J / Ctrl J. */
  onOpen?: () => void;
  /**
   * The framed page: kept mounted while the assistant is closed, so it stays loaded, and
   * transparent over the window while it is open.
   */
  children?: React.ReactNode;
}

/**
 * The platform's assistant in an app: a floating button (`AssistantFab`) while closed, and its
 * framed page over the window while open. The frame is never unmounted, so the page keeps its
 * state. ⌘J / Ctrl J asks for it from anywhere on the page.
 */
export function AssistantDock({
  name,
  openUrl,
  external = false,
  open = false,
  status = 'loading',
  onOpen,
  children,
}: AssistantDockProps) {
  const m = useSharedMessages().ui.assistantDock;

  const latest = React.useRef({ external, openUrl, onOpen });
  latest.current = { external, openUrl, onOpen };

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isModShortcut(event, ASSISTANT_DOCK_SHORTCUT)) return;
      event.preventDefault();
      const current = latest.current;
      if (current.external) window.open(current.openUrl, '_blank', 'noopener');
      else current.onOpen?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (external) return <AssistantFab label={m.ask(name)} href={openUrl} />;

  return (
    <>
      <section
        data-slot="assistant-dock-frame"
        aria-label={m.label(name)}
        hidden={!open}
        className={cn(
          '[&>iframe]:size-full [&>iframe]:border-0 [&>iframe]:bg-transparent',
          open && 'fixed inset-0 z-50',
        )}
      >
        {children}
      </section>
      {/* Kept mounted while open, hidden: the button that opened it stays the focus's place to
          return to. The wrapper, which has no display class, is what hides it. */}
      <div hidden={open}>
        <AssistantFab
          label={status === 'unreachable' ? m.unreachable(name) : m.ask(name)}
          thinking={status === 'loading'}
          onClick={onOpen}
        />
      </div>
    </>
  );
}
