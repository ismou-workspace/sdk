import { useAppSession } from '@ismou-workspace/app-client';
import {
  originOf,
  SETTINGS_FRAME_CHANNEL,
  SETTINGS_FRAME_VERSION,
  type SettingsFrameMessage,
  SettingsHostMessageSchema,
} from '@ismou-workspace/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface SettingsFrameOptions {
  /** The page of its own it shows: Settings keeps it in its address. */
  page: string | null;
  /** The page Settings' address asks for. */
  onPage: (page: string | null) => void;
}

export interface SettingsFrame {
  /** The page is framed (by Settings). */
  framed: boolean;
  /** The part of the frame on screen: where to centre a dialog. */
  view: { top: number; height: number } | null;
  /** A dialog opened or closed: Settings stops scrolling and veils itself. */
  setDialog: (open: boolean) => void;
}

type Sent = SettingsFrameMessage extends infer Message
  ? Message extends unknown
    ? Omit<Message, 'channel' | 'version'>
    : never
  : never;

/**
 * The side of an app's page that the core's Settings frames (a `custom` block). It trusts only
 * its parent, at the core's origin.
 */
export function useSettingsFrame({ page, onPage }: SettingsFrameOptions): SettingsFrame {
  const { coreUrl } = useAppSession();
  const framed = window.parent !== window;
  const [view, setView] = useState<SettingsFrame['view']>(null);
  const latest = useRef(onPage);
  latest.current = onPage;

  const post = useCallback(
    (message: Sent) => {
      const origin = originOf(coreUrl);
      if (!framed || !origin) return;
      window.parent.postMessage(
        { channel: SETTINGS_FRAME_CHANNEL, version: SETTINGS_FRAME_VERSION, ...message },
        origin,
      );
    },
    [coreUrl, framed],
  );

  useEffect(() => {
    if (!framed) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== originOf(coreUrl)) return;
      const message = SettingsHostMessageSchema.safeParse(event.data);
      if (!message.success) return;
      if (message.data.type === 'hello') latest.current(message.data.page);
      else setView({ top: message.data.top, height: message.data.height });
    };
    window.addEventListener('message', onMessage);
    post({ type: 'ready' });
    const measure = () =>
      post({ type: 'height', height: Math.ceil(document.body.getBoundingClientRect().height) });
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => {
      window.removeEventListener('message', onMessage);
      observer.disconnect();
    };
  }, [framed, coreUrl, post]);

  useEffect(() => post({ type: 'page', page }), [post, page]);

  return {
    framed,
    view,
    setDialog: useCallback((open: boolean) => post({ type: 'dialog', open }), [post]),
  };
}
