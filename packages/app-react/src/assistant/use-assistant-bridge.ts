import {
  type AssistantEmbedMessage,
  type AssistantHost,
  type AssistantHostMessage,
  assistantMessage,
  hostTrusts,
  originOf,
  PageContextSchema,
  parseEmbedMessage,
} from '@ismou-workspace/contracts';
import { type RefObject, useEffect, useRef } from 'react';
import { type AssistantRegistry, actionErrorMessage } from './assistant-registry.ts';

/** How long the page waits for more changes before sending its context again. */
export const CONTEXT_DEBOUNCE_MS = 300;

export interface AssistantBridgeOptions {
  /** The frame holding the embed, once loaded. */
  frame: RefObject<HTMLIFrameElement | null>;
  embedUrl: string;
  /** This app, as the embed names it. */
  host: AssistantHost;
  registry: AssistantRegistry | null;
  /** Each load of the frame: the embed says `ready` again. */
  load: number;
  /**
   * Each new value asks the embed to open its panel: at once, or as soon as it is ready. None, or
   * 0, asks nothing.
   */
  openRequest?: number;
  /** The embed said `ready`. */
  onReady: () => void;
  /** The embed's panel closed: the page hides the frame. */
  onClose: () => void;
}

/**
 * The host's side of the assistant bridge (see `docs/architecture/assistant.md`): answers the
 * embed's `ready` with `hello`, sends what the page shows on each change, runs the actions the
 * embed asks for, opens the embed's panel when asked, and trusts only its frame, from the
 * embed's origin.
 */
export function useAssistantBridge({
  frame,
  embedUrl,
  host,
  registry,
  load,
  openRequest = 0,
  onReady,
  onClose,
}: AssistantBridgeOptions): void {
  const ready = useRef(false);
  // An open asked for before the embed was ready: sent once it is.
  const openPending = useRef(false);
  const latest = useRef({ host, registry, onReady, onClose });
  latest.current = { host, registry, onReady, onClose };

  // A new frame load: the embed says `ready` again. Declared before the listener's effect, which
  // runs after it when the registry changes too: the embed said `ready` once for this load, and
  // a registry change must not forget that.
  useEffect(() => {
    ready.current = false;
  }, [frame, embedUrl, load]);

  useEffect(() => {
    const origin = originOf(embedUrl);
    if (!origin) return;

    const post = (message: AssistantHostMessage) =>
      frame.current?.contentWindow?.postMessage(message, origin);

    const sendContext = () => {
      const { registry } = latest.current;
      if (!ready.current || !registry) return;
      const context = PageContextSchema.safeParse(registry.pageContext(document.title));
      if (context.success) post(assistantMessage({ type: 'context', context: context.data }));
    };

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = registry?.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(sendContext, CONTEXT_DEBOUNCE_MS);
    });
    // A registry given after the embed said `ready` (or a new one) is sent at once: nothing else
    // would send it until the next change.
    sendContext();

    const runAction = async (message: Extract<AssistantEmbedMessage, { type: 'run-action' }>) => {
      const { registry } = latest.current;
      try {
        if (!registry) throw new Error('The page offers no actions.');
        const output = await registry.runAction(message.action, message.input);
        post(assistantMessage({ type: 'action-result', callId: message.callId, ok: true, output }));
      } catch (error) {
        post(
          assistantMessage({
            type: 'action-result',
            callId: message.callId,
            ok: false,
            error: actionErrorMessage(error),
          }),
        );
      }
    };

    const onMessage = (event: MessageEvent) => {
      const fromFrame = !!event.source && event.source === frame.current?.contentWindow;
      if (!hostTrusts({ fromFrame, origin: event.origin, embedUrl })) return;
      const message = parseEmbedMessage(event.data);
      if (!message) return;
      const current = latest.current;
      switch (message.type) {
        case 'ready':
          ready.current = true;
          post(assistantMessage({ type: 'hello', host: current.host, title: document.title }));
          sendContext();
          if (openPending.current) post(assistantMessage({ type: 'open' }));
          openPending.current = false;
          current.onReady();
          return;
        case 'run-action':
          if (ready.current) void runAction(message);
          return;
        case 'close':
          current.onClose();
          return;
      }
    };

    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      unsubscribe?.();
      clearTimeout(timer);
    };
  }, [frame, embedUrl, load, registry]);

  // Asked for, the embed opens its panel.
  useEffect(() => {
    if (!openRequest) return;
    const origin = originOf(embedUrl);
    if (!ready.current || !origin) {
      openPending.current = true;
      return;
    }
    frame.current?.contentWindow?.postMessage(assistantMessage({ type: 'open' }), origin);
  }, [openRequest, frame, embedUrl]);
}
