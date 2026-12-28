import { AppSessionContext, type AuthenticatedAppSessionState } from '@ismou-workspace/app-client';
import { SETTINGS_FRAME_CHANNEL, SETTINGS_FRAME_VERSION } from '@ismou-workspace/contracts';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSettingsFrame } from '../src/use-settings-frame.ts';

const CORE = 'https://ismou.example.com';
const envelope = { channel: SETTINGS_FRAME_CHANNEL, version: SETTINGS_FRAME_VERSION };
const session = { coreUrl: `${CORE}/` } as AuthenticatedAppSessionState;
const wrapper = ({ children }: { children: ReactNode }) => (
  <AppSessionContext.Provider value={session}>{children}</AppSessionContext.Provider>
);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useSettingsFrame', () => {
  it('speaks to its parent at the core’s origin, and trusts only it', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    const postMessage = vi.fn();
    const parent = { postMessage } as unknown as Window;
    vi.spyOn(window, 'parent', 'get').mockReturnValue(parent);
    const onPage = vi.fn();
    const { result } = renderHook(() => useSettingsFrame({ page: 'main', onPage }), {
      wrapper,
    });

    expect(result.current.framed).toBe(true);
    expect(postMessage.mock.calls).toEqual([
      [{ ...envelope, type: 'ready' }, CORE],
      [{ ...envelope, type: 'page', page: 'main' }, CORE],
    ]);

    const fromParent = (data: object, origin = CORE) =>
      act(() => {
        const event = new MessageEvent('message', { data, origin });
        Object.defineProperty(event, 'source', { value: parent });
        window.dispatchEvent(event);
      });
    fromParent({ ...envelope, type: 'hello', page: 'keys' }, 'https://evil.example');
    expect(onPage).not.toHaveBeenCalled();
    fromParent({ ...envelope, type: 'hello', page: 'keys' });
    expect(onPage).toHaveBeenCalledWith('keys');
    fromParent({ ...envelope, type: 'view', top: 10, height: 500 });
    expect(result.current.view).toEqual({ top: 10, height: 500 });

    act(() => result.current.setDialog(true));
    expect(postMessage).toHaveBeenLastCalledWith({ ...envelope, type: 'dialog', open: true }, CORE);
  });

  it('does nothing in a page that isn’t framed', () => {
    const post = vi.spyOn(window, 'postMessage');
    const { result } = renderHook(() => useSettingsFrame({ page: null, onPage: vi.fn() }), {
      wrapper,
    });

    expect(result.current.framed).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });
});
