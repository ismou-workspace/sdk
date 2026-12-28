import {
  type BarEmbedMessage,
  type BarHost,
  type BarHostMessage,
  barMessage,
  hostTrusts,
  originOf,
  PageContextSchema,
  parseEmbedMessage,
} from '@ismou-workspace/contracts';
import { type RefObject, useCallback, useEffect, useRef } from 'react';
import { actionErrorMessage, type PageRegistry } from './page-registry.ts';

/** How long the page waits for more changes before sending its context again. */
export const CONTEXT_DEBOUNCE_MS = 300;

export interface BarBridgeOptions {
  /** The frame holding the bar page, once loaded. */
  frame: RefObject<HTMLIFrameElement | null>;
  barUrl: string;
  /** This app, as the bar page names it. */
  host: BarHost;
  registry: PageRegistry | null;
  /** Each load of the frame: the bar page says `ready` again. */
  load: number;
  /** The bar page said `ready`, and was told who hosts it and what it shows. */
  onReady: () => void;
  onNavigate: (path: string) => void;
  onClose: () => void;
}

/**
 * The host's side of the bar bridge (see `docs/architecture/bar.md`): answers `ready` with
 * `hello` and the page's context, sends it again on each change, runs what the bar page asks for,
 * and trusts only its frame, from the bar's origin. Answers how to post a message to it.
 */
export function useBarBridge({
  frame,
  barUrl,
  host,
  registry,
  load,
  onReady,
  onNavigate,
  onClose,
}: BarBridgeOptions): (message: BarHostMessage) => void {
  const ready = useRef(false);
  const latest = useRef({ host, registry, onReady, onNavigate, onClose });
  latest.current = { host, registry, onReady, onNavigate, onClose };

  const post = useCallback(
    (message: BarHostMessage) => {
      const origin = originOf(barUrl);
      if (origin) frame.current?.contentWindow?.postMessage(message, origin);
    },
    [frame, barUrl],
  );

  // A new frame load says `ready` again.
  useEffect(() => {
    ready.current = false;
  }, [frame, barUrl, load]);

  useEffect(() => {
    const sendContext = () => {
      const { registry } = latest.current;
      if (!ready.current || !registry) return;
      const context = PageContextSchema.safeParse(registry.pageContext(document.title));
      if (context.success) post(barMessage({ type: 'context', context: context.data }));
    };

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = registry?.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(sendContext, CONTEXT_DEBOUNCE_MS);
    });

    const answer = async (
      callId: string,
      run: () => Promise<{ output: unknown; label?: string; undo?: object }>,
    ) => {
      try {
        const result = await run();
        post(
          barMessage({ type: 'action-result', callId, ok: true, ...result } as Extract<
            BarHostMessage,
            { type: 'action-result' }
          >),
        );
      } catch (error) {
        post(
          barMessage({
            type: 'action-result',
            callId,
            ok: false,
            error: actionErrorMessage(error),
          }),
        );
      }
    };

    const receive = (message: BarEmbedMessage) => {
      const current = latest.current;
      if (message.type === 'ready') {
        ready.current = true;
        post(barMessage({ type: 'hello', host: current.host, title: document.title }));
        sendContext();
        current.onReady();
        return;
      }
      if (!ready.current) return;
      const page = current.registry;
      switch (message.type) {
        case 'run-action':
          void answer(message.callId, async () => {
            if (!page) throw new Error('The page offers no actions.');
            return page.runAction(message.action, message.input);
          });
          return;
        case 'run-command':
          void answer(message.callId, async () => {
            await page?.runCommand(message.command, message.text);
            return { output: null };
          });
          return;
        case 'local-search': {
          const found = page?.localSearch(message.query) ?? { locked: false, results: [] };
          post(barMessage({ type: 'local-results', callId: message.callId, ...found }));
          return;
        }
        case 'navigate':
          current.onNavigate(message.path);
          return;
        case 'close':
          current.onClose();
          return;
      }
    };

    const onMessage = (event: MessageEvent) => {
      const fromFrame = !!event.source && event.source === frame.current?.contentWindow;
      if (!hostTrusts({ fromFrame, origin: event.origin, barUrl })) return;
      const message = parseEmbedMessage(event.data);
      if (message) receive(message);
    };

    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      unsubscribe?.();
      clearTimeout(timer);
    };
  }, [frame, barUrl, registry, post]);

  return post;
}
