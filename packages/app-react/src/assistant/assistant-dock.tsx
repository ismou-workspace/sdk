import { useAppSession, useLauncher } from '@ismou-workspace/app-client';
import { type LauncherAssistant, type LauncherEntry, originOf } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { type AssistantDockStatus, AssistantDock as AssistantDockView } from '@ismou-workspace/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isCurrentAppEntry } from '../use-launcher.ts';
import { assistantEmbedSrc } from './assistant-color.ts';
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
 * The platform's assistant over the bottom of the app: pass it as `AppFrame`'s `assistant`. It
 * shows the assistant the launcher names, unless this app is the assistant, framing its embed
 * when both are one site (a link opening it in a new tab otherwise). The embed draws its
 * composer and its answers in a transparent frame, as tall as they are; the frame loads with
 * the app and stays loaded while the app navigates. ⌘J / Ctrl J puts the focus in it; Escape
 * there gives it back. Renders nothing without an assistant.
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
  const [height, setHeight] = useState(0);
  const [focusRequest, setFocusRequest] = useState(0);
  // Where the focus was on the page when the assistant took it: it goes back there.
  const returnFocus = useRef<HTMLElement | null>(null);

  const external =
    !current || !canFrameAssistant(assistant.embedUrl, window.location.href, session.coreUrl);
  // The embed draws with this app's colour.
  const [src] = useState(() => assistantEmbedSrc(assistant.embedUrl));

  // The embed says `ready` in time, or the dock says it can't be reached.
  useEffect(() => {
    if (status !== 'loading' || external) return;
    const timer = setTimeout(() => setStatus('unreachable'), ASSISTANT_READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status, external]);

  const takeFocus = useCallback(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== frame.current && active !== document.body)
      returnFocus.current = active;
    frame.current?.focus();
    setFocusRequest((previous) => previous + 1);
  }, []);

  const giveFocusBack = useCallback(() => {
    const target = returnFocus.current;
    returnFocus.current = null;
    if (target?.isConnected) target.focus();
    else frame.current?.blur();
  }, []);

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
    focusRequest,
    onReady: () => setStatus('ready'),
    onSize: setHeight,
    onClose: giveFocusBack,
  });

  return (
    <AssistantDockView
      name={assistant.name}
      openUrl={openUrl}
      external={external}
      status={status}
      onFocusRequest={takeFocus}
      onRetry={() => {
        setStatus('loading');
        setHeight(0);
        setLoad((previous) => previous + 1);
      }}
    >
      {!external && (
        <iframe
          key={load}
          ref={frame}
          src={src}
          title={m.frameTitle(assistant.name)}
          allow={FRAME_ALLOW}
          sandbox={FRAME_SANDBOX}
          // As tall as the embed says; transparent around what it shows.
          style={{ height }}
          onError={() => setStatus('unreachable')}
        />
      )}
    </AssistantDockView>
  );
}
