import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowSquareOutIcon, PlugsIcon, SparkleIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { useAssistantShown } from '../layout/app-frame-context.ts';
import { cn } from '../lib/cn.ts';
import { isModShortcut } from '../lib/keyboard.ts';
import { AssistantBar, AssistantSurface } from './assistant-bar.tsx';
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

/**
 * The platform's assistant in an app (`AssistantDock` of `@ismou-workspace/app-react`, as
 * `AppFrame`'s `assistant`): its composer, one line floating over the bottom of the panels,
 * half their width from the `md` breakpoint. The assistant's page draws it, in a transparent
 * frame, with its answers in cards above it (in an `AssistantSurface`, as the dock's own bars);
 * until it is ready, a bar of the same look stands for it (loading, or failing, with a retry).
 * ⌘J / Ctrl J puts the focus in it.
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
        <AssistantSurface>
          <AssistantBar
            href={openUrl}
            icon={<SparkleIcon weight="fill" />}
            action={<ArrowSquareOutIcon aria-hidden className="mx-2 size-4 shrink-0" />}
          >
            {m.ask(name)}
          </AssistantBar>
        </AssistantSurface>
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
            <AssistantSurface>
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
            </AssistantSurface>
          )}
          {status === 'unreachable' && (
            <AssistantSurface>
              <AssistantBar
                role="alert"
                icon={<PlugsIcon />}
                action={
                  onRetry && (
                    <Button variant="ghost" size="sm" onClick={onRetry}>
                      {t.common.retry}
                    </Button>
                  )
                }
              >
                {m.unreachable(name)}
              </AssistantBar>
            </AssistantSurface>
          )}
        </>
      )}
    </section>
  );
}
