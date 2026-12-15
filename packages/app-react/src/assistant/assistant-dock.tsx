import { useAppSession, useLauncher } from '@ismou-workspace/app-client';
import { type LauncherAssistant, type LauncherEntry, originOf } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { type AssistantDockStatus, AssistantDock as AssistantDockView } from '@ismou-workspace/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isCurrentAppEntry } from '../use-launcher.ts';
import { canFrameAssistant } from './assistant-framing.ts';
import { useAssistantRegistry } from './use-assistant.ts';
import { useAssistantBridge } from './use-assistant-bridge.ts';

/** How long the embed has to say `ready` before the dock says it can't be reached. */
export const ASSISTANT_READY_TIMEOUT_MS = 10_000;

/** What the assistant's frame may use: dictation, and copying an answer. */
const FRAME_ALLOW = 'microphone; clipboard-write';

/** What the assistant's frame may do: run, keep its session, send forms, open tabs, download. */
const FRAME_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads';

/**
 * The platform's assistant over an app: render it beside `AppFrame`, not inside it. It shows the
 * button the launcher's assistant asks for, floating bottom right, unless this app is the
 * assistant. The button opens the assistant's embed, framed over the window when both are one site
 * (a link opening it in a new tab otherwise). The frame stays loaded while the app navigates.
 * ⌘J / Ctrl J opens it too. Renders nothing without an assistant.
 */
export function AssistantDock() {
  const launcher = useLauncher();
  const assistant = launcher.data?.assistant;
  if (!assistant || !launcher.data) return null;
  const entries = launcher.data.entries;
  const current = entries.find((entry) => isCurrentAppEntry(entry));
  if (current?.id === assistant.appId) return null;
  return (
    <ConnectedDock
      assistant={assistant}
      current={current}
      openUrl={
        entries.find((entry) => entry.id === assistant.appId)?.url ??
        originOf(assistant.embedUrl) ??
        assistant.embedUrl
      }
    />
  );
}

function ConnectedDock({
  assistant,
  current,
  openUrl,
}: {
  assistant: LauncherAssistant;
  /** This app's entry: the embed trusts a `hello` naming it. */
  current: LauncherEntry | undefined;
  openUrl: string;
}) {
  const m = useSharedMessages().ui.assistantDock;
  const session = useAppSession();
  const registry = useAssistantRegistry();
  const frame = useRef<HTMLIFrameElement>(null);
  const [load, setLoad] = useState(1);
  const [status, setStatus] = useState<AssistantDockStatus>('loading');
  const [open, setOpen] = useState(false);
  const [openRequest, setOpenRequest] = useState(0);
  // Where the focus was on the page when the assistant opened: it goes back there once closed.
  const returnFocus = useRef<HTMLElement | null>(null);

  const external =
    !current || !canFrameAssistant(assistant.embedUrl, window.location.href, session.coreUrl);

  const hide = useCallback(() => setOpen(false), []);

  // Once the frame is hidden, the focus goes back to where it was. This runs after the render: the
  // button it returns to is hidden while the frame is open, and can't take the focus before.
  useEffect(() => {
    if (open) return;
    const target = returnFocus.current;
    returnFocus.current = null;
    if (target?.isConnected) target.focus();
  }, [open]);

  // The embed says `ready` in time, or the dock says it can't be reached, and closes the frame:
  // a transparent frame left open would cover the window with nothing to close it.
  useEffect(() => {
    if (status !== 'loading' || external) return;
    const timer = setTimeout(() => {
      setStatus('unreachable');
      hide();
    }, ASSISTANT_READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status, external, hide]);

  const show = useCallback(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== frame.current && active !== document.body)
      returnFocus.current = active;
    setOpen(true);
    setOpenRequest((previous) => previous + 1);
  }, []);

  // Unreachable, the button loads the embed again rather than opening an empty frame.
  const onOpen = useCallback(() => {
    if (status === 'unreachable') {
      setStatus('loading');
      setLoad((previous) => previous + 1);
      return;
    }
    show();
  }, [status, show]);

  useAssistantBridge({
    frame,
    embedUrl: assistant.embedUrl,
    host: {
      appId: current?.id ?? '',
      name: current?.name ?? '',
      url: current?.url ?? window.location.origin,
    },
    registry,
    load,
    openRequest,
    onReady: () => setStatus('ready'),
    onClose: hide,
  });

  return (
    <AssistantDockView
      name={assistant.name}
      openUrl={openUrl}
      external={external}
      open={open}
      status={status}
      onOpen={onOpen}
    >
      {!external && (
        <iframe
          key={load}
          ref={frame}
          src={assistant.embedUrl}
          title={m.frameTitle(assistant.name)}
          allow={FRAME_ALLOW}
          sandbox={FRAME_SANDBOX}
        />
      )}
    </AssistantDockView>
  );
}
