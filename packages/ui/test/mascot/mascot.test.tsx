import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FLUFFY_MASCOT_LIMIT, MASCOT_BODY, Mascot } from '../../src/mascot/mascot.tsx';
import { destroy, fluffy, mountAvatar, update } from '../support/mock-open-bot-avatar.ts';

vi.mock('open-bot-avatar/dom', () => import('../support/mock-open-bot-avatar.ts'));
vi.mock('open-bot-avatar/materials/fluffy', () => import('../support/mock-open-bot-avatar.ts'));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/** The options of the nth mount. */
const mountOptions = (index: number) => mountAvatar.mock.calls[index]?.[1] ?? {};

/** The material of each mount, in order. */
const materials = () => mountAvatar.mock.calls.map(([, options]) => options.material);

describe('Mascot', () => {
  it('mounts the bundled definition, fluffy and idle, into a square host', () => {
    const { container } = render(<Mascot size={48} color="white" label="Ismou" />);

    const host = container.querySelector('[data-slot="mascot"]') as HTMLElement;
    expect(host.style.width).toBe('48px');
    expect(host.style.height).toBe('48px');
    expect(mountAvatar).toHaveBeenCalledTimes(1);
    const [mountedHost, options] = mountAvatar.mock.calls[0] ?? [];
    expect(mountedHost).toBe(host);
    expect(options).toMatchObject({
      color: 'white',
      label: 'Ismou',
      followPointer: true,
      still: false,
      state: 'idle',
      material: fluffy,
      definition: { version: 1, name: 'Mascot' },
    });
  });

  it('is thinking while asked to, and goes back to idle', () => {
    const { rerender } = render(<Mascot size={32} thinking />);
    expect(mountOptions(0).state).toBe('thinking');

    rerender(<Mascot size={32} thinking={false} />);
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ state: 'idle' }));
    expect(mountAvatar).toHaveBeenCalledTimes(1);
  });

  it('updates colors in place and destroys on unmount', () => {
    const { rerender, unmount } = render(<Mascot size={32} />);

    rerender(<Mascot size={32} color="red" />);
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ color: 'red' }));
    expect(mountAvatar).toHaveBeenCalledTimes(1);

    unmount();
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it('remounts with another definition when its body changes', () => {
    const { rerender } = render(<Mascot size={32} />);

    rerender(<Mascot size={32} body="M 10 10 H 90 V 90 H 10 Z" />);

    expect(destroy).toHaveBeenCalledTimes(1);
    expect(mountAvatar).toHaveBeenCalledTimes(2);
    const definition = mountOptions(1).definition as { body: { path: string } };
    // The path as the library reads it back.
    expect(definition.body.path).toBe('M10 10L90 10L90 90L10 90Z');
    expect(mountOptions(0).definition).not.toBe(mountOptions(1).definition);
  });

  it('keeps the platform body when none is given', () => {
    render(<Mascot size={32} />);

    const definition = mountOptions(0).definition as { body: { path: string } };
    expect(definition.body.path).toBe(MASCOT_BODY);
  });

  it('draws stills flat, without taking a live slot', () => {
    render(<Mascot size={16} still />);
    render(<Mascot size={16} still />);
    render(
      <div>
        {Array.from({ length: FLUFFY_MASCOT_LIMIT }, (_, index) => (
          <Mascot key={index} size={16} />
        ))}
      </div>,
    );

    expect(materials()).toEqual([
      'flat',
      'flat',
      ...Array.from({ length: FLUFFY_MASCOT_LIMIT }, () => fluffy),
    ]);
  });

  it('draws flat once the page has its fluffy mascots, and takes a slot back on destroy', () => {
    const page = render(
      <div>
        {Array.from({ length: FLUFFY_MASCOT_LIMIT }, (_, index) => (
          <Mascot key={index} size={16} />
        ))}
      </div>,
    );
    expect(materials().every((material) => material === fluffy)).toBe(true);

    render(<Mascot size={16} />);
    expect(materials().at(-1)).toBe('flat');

    page.unmount();
    render(<Mascot size={16} />);
    expect(materials().at(-1)).toBe(fluffy);
  });
});
