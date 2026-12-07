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
   * Each new value asks the embed to focus its composer (the assistant's shortcut, on the page):
   * at once, or as soon as it is ready. None, or 0, asks nothing.
   */
  focusRequest?: number;
  /** The embed said `ready`. */
  onReady: () => void;
  /** The embed's height, in CSS pixels: the frame takes it. */
  onSize: (height: number) => void;
  /** Escape, or the assistant's shortcut, inside the frame: the focus goes back to the page. */
  onClose: () => void;
}

/**
 * The host's side of the assistant bridge (see `docs/architecture/assistant.md`): answers the
 * embed's `ready` with `hello`, sends what the page shows on each change, runs the actions the
 * embed asks for, sizes its frame as the embed says, and trusts only its frame, from the
 * embed's origin.
 */
export function useAssistantBridge({
  frame,
  embedUrl,
  host,
  registry,
  load,
  focusRequest = 0,
  onReady,
  onSize,
  onClose,
}: AssistantBridgeOptions): void {
  const ready = useRef(false);
  // A focus asked for before the embed was ready: sent once it is.
  const focusPending = useRef(false);
  const latest = useRef({ host, registry, onReady, onSize, onClose });
  latest.current = { host, registry, onReady, onSize, onClose };

  useEffect(() => {
    const origin = originOf(embedUrl);
    if (!origin) return;
    ready.current = false;

    const post = (message: AssistantHostMessage) =>
      frame.current?.contentWindow?.postMessage(message, origin);

    const sendContext = () => {
      const { registry } = latest.current;
      if (!ready.current || !registry) return;
      const context = PageContextSchema.safeParse(registry.pageContext(document.title));
      if (context.success) post(assistantMessage({ type: 'context', context: context.data }));
    };

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = latest.current.registry?.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(sendContext, CONTEXT_DEBOUNCE_MS);
    });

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
          if (focusPending.current) post(assistantMessage({ type: 'focus' }));
          focusPending.current = false;
          current.onReady();
          return;
        case 'size':
          current.onSize(message.height);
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
  }, [frame, embedUrl, load]);

  // Asked for, the embed puts the focus in its composer.
  useEffect(() => {
    if (!focusRequest) return;
    const origin = originOf(embedUrl);
    if (!ready.current || !origin) {
      focusPending.current = true;
      return;
    }
    frame.current?.contentWindow?.postMessage(assistantMessage({ type: 'focus' }), origin);
  }, [focusRequest, frame, embedUrl]);
}
