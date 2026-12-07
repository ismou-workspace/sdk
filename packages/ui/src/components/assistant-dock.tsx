import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowSquareOutIcon, PlugsIcon, SparkleIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { useAssistantShown } from '../layout/app-frame-context.ts';
import { cn } from '../lib/cn.ts';
import { isModShortcut } from '../lib/keyboard.ts';
import { Button } from './button.tsx';
import { ChatComposer } from './chat-composer.tsx';
import { Spinner } from './spinner.tsx';

/** The letter of the assistant's shortcut, with ⌘ or Ctrl: J. */
export const ASSISTANT_DOCK_SHORTCUT = 'j';

/** Where the assistant's page stands: loading, answering, or not answering. */
export type AssistantDockStatus = 'loading' | 'ready' | 'unreachable';

export interface AssistantDockProps {
  /** The assistant's name: "Ask Artemis…". */
  name: string;
  /** The assistant on a page of its own, in a new tab. */
  openUrl: string;
  /**
   * The assistant lives on another site, where its page can't be framed: the bar is a link
   * opening it in a new tab.
   */
  external?: boolean;
  status?: AssistantDockStatus;
  /** Loads the assistant's page again, once it did not answer. */
  onRetry?: () => void;
  /** ⌘J / Ctrl J on the page: the assistant takes the focus, into its composer. */
  onFocusRequest?: () => void;
  /**
   * The frame of the assistant's page, transparent, as tall as what it shows (its composer, the
   * cards above it): shown once the page is ready, a bar standing for it until then.
   */
  children?: React.ReactNode;
  className?: string;
}

/** A bar floating over the page, as the assistant's composer is. */
const FLOATING_BAR_CLASS_NAME =
  'flex min-h-12 items-center gap-2 rounded-xl border bg-card p-2 text-sm shadow-lg';

/** Where a bar's icon stands, as in the composer. */
function BarIcon({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center text-primary [&_svg]:size-5"
    >
      {children}
    </span>
  );
}

/**
 * The platform's assistant in an app (`AssistantDock` of `@ismou-workspace/app-react`, as
 * `AppFrame`'s `assistant`): its composer, one line floating over the bottom of the panels,
 * half their width from the `md` breakpoint. The assistant's page draws it, in a transparent
 * frame, with its answers in cards above it; until it is ready, a bar of the same look stands
 * for it (loading, or failing, with a retry). ⌘J / Ctrl J puts the focus in it.
 */
export function AssistantDock({
  name,
  openUrl,
  external = false,
  status = 'loading',
  onRetry,
  onFocusRequest,
  children,
  className,
}: AssistantDockProps) {
  const t = useSharedMessages();
  const m = t.ui.assistantDock;
  useAssistantShown();

  const latest = React.useRef({ onFocusRequest, external, openUrl });
  latest.current = { onFocusRequest, external, openUrl };

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isModShortcut(event, ASSISTANT_DOCK_SHORTCUT)) return;
      event.preventDefault();
      const current = latest.current;
      if (current.external) window.open(current.openUrl, '_blank', 'noopener');
      else current.onFocusRequest?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <section
      data-slot="assistant-dock"
      data-status={external ? 'external' : status}
      aria-label={m.label(name)}
      className={cn('flex w-full max-w-3xl flex-col md:w-1/2', className)}
    >
      {external ? (
        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            FLOATING_BAR_CLASS_NAME,
            'text-muted-foreground outline-none transition-colors hover:text-foreground focus-ring',
          )}
        >
          <BarIcon>
            <SparkleIcon weight="fill" />
          </BarIcon>
          <span className="min-w-0 flex-1 truncate">{m.ask(name)}</span>
          <ArrowSquareOutIcon aria-hidden className="mx-2 size-4 shrink-0" />
        </a>
      ) : (
        <>
          {/*
            The frame, transparent and as tall as its page says: kept out of sight, still
            loading, until the page is ready.
          */}
          <div
            data-slot="assistant-dock-frame"
            className={cn(
              '[&>iframe]:block [&>iframe]:w-full [&>iframe]:border-0 [&>iframe]:bg-transparent',
              status !== 'ready' && 'invisible absolute h-0 overflow-hidden',
            )}
          >
            {children}
          </div>
          {status === 'loading' && (
            <ChatComposer
              layout="bar"
              value=""
              onValueChange={() => {}}
              onSubmit={() => {}}
              canSubmit={false}
              icon={<Spinner aria-label={m.loading(name)} className="text-primary" />}
              placeholder={m.placeholder(name)}
              disabled
            />
          )}
          {status === 'unreachable' && (
            <div role="alert" className={FLOATING_BAR_CLASS_NAME}>
              <BarIcon>
                <PlugsIcon />
              </BarIcon>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                {m.unreachable(name)}
              </span>
              {onRetry && (
                <Button variant="ghost" size="sm" onClick={onRetry}>
                  {t.common.retry}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
