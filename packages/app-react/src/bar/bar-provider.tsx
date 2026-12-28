import { useAppSession, useLauncher } from '@ismou-workspace/app-client';
import { BAR_LIMITS, barMessage } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import { type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMessagesContext } from '../messages/messages-context.ts';
import { isCurrentAppEntry } from '../use-launcher.ts';
import { BarContext, type BarTarget, type OpenBarRequest } from './bar-context.ts';
import { canFrameCorePage } from './framing.ts';
import { useBarBridge } from './use-bar-bridge.ts';
import { PageRegistryContext } from './use-page.ts';

/** How long the bar page has to say `ready` before it is taken away. */
export const BAR_READY_TIMEOUT_MS = 10_000;

/** The bar page is loaded this long after the page shows, ahead of being asked for. */
export const BAR_PRELOAD_DELAY_MS = 2_000;

/** What the frame may use: dictation, and copying an answer. */
const FRAME_ALLOW = 'microphone; clipboard-write';

/**
 * What the frame may do: run, keep its session, send forms, open tabs, download, and go to
 * another app in this tab on a click.
 */
const FRAME_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-top-navigation-by-user-activation';

/** The bar page's address with what was typed, where it can't be framed. */
function barLink(barUrl: string, text: string): string {
  const url = new URL(barUrl);
  if (text) url.searchParams.set('q', text);
  return url.href;
}

/**
 * Holds the core's bar page for the whole app, so that it stays loaded while the app navigates:
 * framed over the window when both are one site, in a modal dialog (the page behind is inert).
 * The closed bar (`AppBar`) is drawn by each page.
 */
export function BarProvider({ children }: { children: ReactNode }) {
  const launcher = useLauncher();
  const { appId, coreUrl } = useAppSession();
  const registry = useContext(PageRegistryContext);
  const { navigate } = useMessagesContext();
  const title = useSharedMessages().platform.bar.frameTitle;

  const barUrl = launcher.data?.bar.url;
  const target: BarTarget = !barUrl
    ? launcher.isError
      ? 'down'
      : 'loading'
    : canFrameCorePage(barUrl, window.location.href, coreUrl)
      ? 'frame'
      : 'link';

  const [value, write] = useState('');
  const [wanted, setWanted] = useState(false);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<OpenBarRequest | null>(null);
  const [isOpen, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  // Which load of the frame this is: the bridge expects `ready` of each.
  const [load, setLoad] = useState(0);

  const frame = useRef<HTMLIFrameElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  // Where the focus was when the bar was asked for: it goes back there once closed.
  const returnFocus = useRef<HTMLElement | null>(null);
  const latestValue = useRef(value);
  latestValue.current = value;

  const framed = wanted && target === 'frame';
  const current = launcher.data?.entries.find((entry) => isCurrentAppEntry(entry));
  const close = useCallback(() => setOpen(false), []);

  const post = useBarBridge({
    frame,
    barUrl: barUrl ?? '',
    host: {
      appId: current?.id ?? appId,
      name: current?.name ?? appId,
      url: current?.url ?? window.location.origin,
    },
    registry,
    load,
    onReady: () => setReady(true),
    onNavigate: (path) => {
      navigate(path);
      close();
    },
    onClose: close,
  });

  const open = useCallback(
    (request: OpenBarRequest) => {
      if (request.text !== undefined) write(request.text);
      if (target === 'down') return;
      if (target === 'link') {
        navigateToUrl(barLink(barUrl ?? '', request.text ?? latestValue.current));
        return;
      }
      const active = document.activeElement;
      if (active instanceof HTMLElement && active !== document.body && active !== frame.current) {
        returnFocus.current = active;
      }
      setFailed(false);
      setWanted(true);
      setPending(request);
    },
    [target, barUrl],
  );

  const prepare = useCallback(() => setWanted(true), []);
  const retry = useCallback(() => open({ mode: 'search' }), [open]);
  useEffect(() => {
    if (target !== 'frame') return;
    const timer = setTimeout(prepare, BAR_PRELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, [target, prepare]);

  // The bar page says `ready` in time, or it is taken away: a transparent frame left over the
  // window would have nothing to close it.
  const asked = pending !== null;
  useEffect(() => {
    if (!framed || ready) return;
    const timer = setTimeout(() => {
      setWanted(false);
      setLoad((previous) => previous + 1);
      setPending(null);
      if (asked) setFailed(true);
    }, BAR_READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [framed, ready, asked]);

  // What was asked for, once the bar page can take it: it then holds the text.
  useEffect(() => {
    if (!pending || !ready || !framed) return;
    post(
      barMessage({
        type: 'open',
        mode: pending.mode,
        text: (pending.text ?? latestValue.current).slice(0, BAR_LIMITS.textLength),
        attach: (pending.attach ?? []).slice(0, BAR_LIMITS.attachments),
      }),
    );
    setPending(null);
    setOpen(true);
    write('');
  }, [pending, ready, framed, post]);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen === wasOpen.current) return;
    wasOpen.current = isOpen;
    if (isOpen) {
      dialog.current?.showModal();
      frame.current?.focus();
      return;
    }
    dialog.current?.close();
    // Run after the render: the closed bar is hidden while open, and couldn't take the focus.
    const previous = returnFocus.current;
    returnFocus.current = null;
    if (previous?.isConnected) previous.focus();
  }, [isOpen]);

  return (
    <BarContext.Provider
      value={{
        target,
        value,
        write,
        open,
        prepare,
        isOpen,
        opening: asked,
        failed,
        retry,
      }}
    >
      {children}
      {framed &&
        createPortal(
          <dialog
            ref={dialog}
            aria-label={title}
            onCancel={(event) => {
              event.preventDefault();
              close();
            }}
            className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 backdrop:bg-transparent"
          >
            <iframe
              key={load}
              ref={frame}
              src={barUrl}
              title={title}
              allow={FRAME_ALLOW}
              sandbox={FRAME_SANDBOX}
              className="block size-full border-0"
            />
          </dialog>,
          document.body,
        )}
    </BarContext.Provider>
  );
}
