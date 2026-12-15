import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import type { PaletteColor } from '../brand/app-brands.ts';

/** The controls a person can focus: the first of them takes the focus when the panel opens. */
const FOCUSABLE =
  'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/** The text a person writes in: the panel's composer, which takes the focus when it opens. */
const TEXT_FIELD = 'textarea:not([disabled]), input[type="text"]:not([disabled])';

/**
 * The assistant's button, `AssistantFab`, floats `right-6 bottom-6` with its 44px mascot: its centre
 * is this far from the window's bottom-right corner. The panel grows out of there.
 */
const BUTTON_CENTRE_FROM_CORNER = 46;

/**
 * How long the exit plays before the panel is hidden: the panel's own exit (`panel-exit`, the longest
 * of the exit's animations, 190 ms). The mascot's flight back to its button is shorter than it.
 */
const EXIT_MS = 190;

export interface AssistantPanelProps {
  open: boolean;
  onClose: () => void;
  /** The exit has played and the panel is hidden: the button it closed into may now appear. */
  onExited?: () => void;
  /** The app's colour, which the assistant's mascot and send button take. Inherited when absent. */
  primary?: PaletteColor;
  /** The caller's composer, chip and answer card. */
  children: React.ReactNode;
}

/**
 * The assistant's mascot, in its panel: it flies in from the corner where its button is, and back
 * to it when the panel closes (see `AssistantPanel`, which measures the way there).
 */
export function AssistantMascot({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-slot="assistant-panel-mascot"
      className="motion-safe:animate-mascot-fly-in motion-safe:group-data-[closing]/panel:animate-mascot-fly-out"
    >
      {children}
    </div>
  );
}

/**
 * The assistant, opened from its button: its content in a centred column near the top of the
 * window, the page dimmed behind it. A click beside the content, or Escape, closes it. Always
 * mounted, hidden while closed, so its children keep their state.
 */
export function AssistantPanel({
  open,
  onClose,
  onExited,
  primary,
  children,
}: AssistantPanelProps) {
  const t = useSharedMessages().ui.assistantPanel;

  const latest = React.useRef(onClose);
  latest.current = onClose;
  const exited = React.useRef(onExited);
  exited.current = onExited;
  const panel = React.useRef<HTMLDivElement>(null);
  const column = React.useRef<HTMLDivElement>(null);
  // Shown while open, and for its exit after it: the panel is hidden once the exit has played.
  // Derived during render, so an opened panel is visible in the same commit (its focus can move).
  const [shown, setShown] = React.useState(open);
  const [closing, setClosing] = React.useState(false);
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setShown(true);
      setClosing(false);
    } else {
      setClosing(true);
    }
  }

  // Closing, the exit plays, then the panel is hidden. Reopened meanwhile, the timer is dropped.
  React.useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setShown(false);
      setClosing(false);
      exited.current?.();
    }, EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);

  // Opened, the column scales from the button's centre: its transform-origin is that point, in the
  // column's own box. Its mascots fly from the button too, so each gets the way back to it. Layout
  // offsets (not bounding boxes) are read, so the animations themselves can't skew them.
  React.useLayoutEffect(() => {
    const element = column.current;
    if (!open || !element) return;
    const buttonX = document.documentElement.clientWidth - BUTTON_CENTRE_FROM_CORNER;
    const buttonY = document.documentElement.clientHeight - BUTTON_CENTRE_FROM_CORNER;
    element.style.transformOrigin = `${buttonX - element.offsetLeft}px ${buttonY - element.offsetTop}px`;
    const mascots = element.querySelectorAll<HTMLElement>('[data-slot="assistant-panel-mascot"]');
    for (const mascot of mascots) {
      const centreX = element.offsetLeft + mascot.offsetLeft + mascot.offsetWidth / 2;
      const centreY = element.offsetTop + mascot.offsetTop + mascot.offsetHeight / 2;
      mascot.style.setProperty('--fly-x', `${buttonX - centreX}px`);
      mascot.style.setProperty('--fly-y', `${buttonY - centreY}px`);
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // An Escape some layer inside the panel already used (a menu, a dialog) closes only that.
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Opened, the focus moves into the panel: to its text, the composer's, before any button of it.
  React.useEffect(() => {
    if (!open) return;
    const text = panel.current?.querySelector<HTMLElement>(TEXT_FIELD);
    const first = text ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
  }, [open]);

  return (
    <div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label={t.label}
      data-slot="assistant-panel"
      data-primary={primary}
      data-closing={closing ? '' : undefined}
      hidden={!shown}
      className="group/panel fixed inset-0 z-50 flex justify-center overflow-y-auto"
    >
      {/* A click on the dimmed page, beside the content, closes the panel; Escape does too. */}
      <div
        aria-hidden
        data-slot="assistant-panel-backdrop"
        className="fixed inset-0 bg-foreground/20 backdrop-blur-xs motion-safe:animate-backdrop-enter motion-safe:group-data-[closing]/panel:animate-backdrop-exit"
        onClick={onClose}
      />
      {/* The dialog scrolls, full width: its scrollbar is the page’s, at its right edge. Its column
          grows out of the assistant's button, and shrinks back into it. */}
      <div
        ref={column}
        className="relative flex w-full max-w-2xl flex-col gap-2 self-start px-4 pt-16 pb-4 motion-safe:animate-panel-enter sm:pt-20 motion-safe:group-data-[closing]/panel:animate-panel-exit"
      >
        {children}
      </div>
    </div>
  );
}
