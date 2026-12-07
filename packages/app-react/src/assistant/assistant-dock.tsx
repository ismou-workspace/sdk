import { type LauncherAssistant, type LauncherEntry, originOf } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { type AssistantDockStatus, AssistantDock as AssistantDockView } from '@ismou-workspace/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppSession } from '../use-app-session.ts';
import { isCurrentAppEntry, useLauncher } from '../use-launcher.ts';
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
 * The platform's assistant at the bottom of the app: pass it as `AppFrame`'s `assistant`. It
 * shows the assistant the launcher names, unless this app is the assistant, framing its embed
 * when both are one site (a link opening it in a new tab otherwise). The frame loads on the
 * bar's first hover, focus or open, and stays loaded while the app navigates. Renders nothing
 * without an assistant.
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
  const [open, setOpen] = useState(false);
  const [load, setLoad] = useState(0);
  const [status, setStatus] = useState<AssistantDockStatus>('idle');

  const external =
    !current || !canFrameAssistant(assistant.embedUrl, window.location.href, session.coreUrl);

  const start = useCallback(() => {
    setStatus((previous) => (previous === 'idle' ? 'loading' : previous));
    setLoad((previous) => (previous === 0 ? 1 : previous));
  }, []);

  // The embed says `ready` in time, or the dock says it can't be reached.
  useEffect(() => {
    if (status !== 'loading') return;
    const timer = setTimeout(() => setStatus('unreachable'), ASSISTANT_READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status]);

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
    open,
    onReady: () => setStatus('ready'),
    onClose: () => setOpen(false),
    onToggle: () => setOpen((previous) => !previous),
  });

  return (
    <AssistantDockView
      name={assistant.name}
      iconUrl={assistant.iconUrl}
      open={open}
      onOpenChange={setOpen}
      openUrl={openUrl}
      external={external}
      onIntent={start}
      status={status}
      onRetry={() => {
        setStatus('loading');
        setLoad((previous) => previous + 1);
      }}
    >
      {load > 0 && !external && (
        <iframe
          key={load}
          ref={frame}
          src={assistant.embedUrl}
          title={m.frameTitle(assistant.name)}
          allow={FRAME_ALLOW}
          sandbox={FRAME_SANDBOX}
          onError={() => setStatus('unreachable')}
        />
      )}
    </AssistantDockView>
  );
}
