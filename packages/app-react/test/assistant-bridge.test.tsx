import { type AssistantEmbedMessage, assistantMessage } from '@ismou-workspace/contracts';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistantRegistry } from '../src/assistant/assistant-registry.ts';
import { useAssistantBridge } from '../src/assistant/use-assistant-bridge.ts';

afterEach(cleanup);

const ORIGIN = window.location.origin;
const EMBED_URL = `${ORIGIN}/artemis/embed`;
const HOST = { appId: 'drive', name: 'Drive', url: `${ORIGIN}/` };

/** A page holding the bridge, its frame being the embed. */
function Page({ registry }: { registry: AssistantRegistry | null }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useAssistantBridge({
    frame,
    embedUrl: EMBED_URL,
    host: HOST,
    registry,
    load: 1,
    onReady: () => {},
    onClose: () => {},
  });
  return <iframe ref={frame} title="Embed" />;
}

/** The embed posts a message to the page, from its frame. */
function fromEmbed(message: AssistantEmbedMessage, source: Window | null) {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data: message, origin: ORIGIN, source }));
  });
}

describe('useAssistantBridge', () => {
  it('subscribes to a registry given after the first render, and keeps the embed ready', async () => {
    const { rerender } = render(<Page registry={null} />);
    const embed = screen.getByTitle('Embed') as HTMLIFrameElement;
    const post = vi.spyOn(embed.contentWindow as Window, 'postMessage');

    // Ready, with no registry yet: the page says hello, and sends no context.
    fromEmbed(assistantMessage({ type: 'ready' }), embed.contentWindow);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'hello' }), ORIGIN);

    // The registry arrives: it is subscribed to, and its context is sent at once.
    const registry = new AssistantRegistry();
    const subscribe = vi.spyOn(registry, 'subscribe');
    rerender(<Page registry={registry} />);

    expect(subscribe).toHaveBeenCalledOnce();
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'context' }), ORIGIN);

    // The embed's `ready` still holds for this load: its actions run.
    fromEmbed(
      assistantMessage({ type: 'run-action', callId: 'c1', action: 'missing', input: {} }),
      embed.contentWindow,
    );
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'action-result', callId: 'c1', ok: false }),
        ORIGIN,
      ),
    );
  });
});
