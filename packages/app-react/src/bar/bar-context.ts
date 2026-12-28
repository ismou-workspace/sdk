import type { BarMode, PageEntity } from '@ismou-workspace/contracts';
import { createContext, useContext } from 'react';

/** A request to open the bar. */
export interface OpenBarRequest {
  mode: BarMode;
  /** Put in the field; what is already there otherwise. */
  text?: string;
  /** What a question is about: the selection. */
  attach?: readonly PageEntity[];
}

/**
 * How the closed bar stands: `loading` while the core hasn't answered the launcher, `down` when
 * it can't, `link` when the core's page can't be framed, `frame` otherwise.
 */
export type BarTarget = 'loading' | 'down' | 'link' | 'frame';

export interface BarController {
  target: BarTarget;
  /** What is written in the closed field, until the core's page has it. */
  value: string;
  write: (value: string) => void;
  open: (request: OpenBarRequest) => void;
  /** Loads the core's page ahead: the person is coming to the bar. */
  prepare: () => void;
  isOpen: boolean;
  /** Asked to open, and waiting for the core's page. */
  opening: boolean;
  /** The core's page didn't answer in time. */
  failed: boolean;
  retry: () => void;
}

export const BarContext = createContext<BarController | null>(null);

export function useBarController(): BarController {
  const bar = useContext(BarContext);
  if (!bar) throw new Error('The bar needs `PlatformProvider`.');
  return bar;
}

/** Opens the bar from elsewhere: "Ask Artemis" on a selection. */
export function useOpenBar(): (request: OpenBarRequest) => void {
  return useBarController().open;
}
