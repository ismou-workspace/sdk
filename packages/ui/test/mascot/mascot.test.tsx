import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MASCOT_BODY, Mascot } from '../../src/mascot/mascot.tsx';
import { destroy, mountAvatar, update } from '../support/mock-open-bot-avatar.ts';

vi.mock('open-bot-avatar/dom', () => import('../support/mock-open-bot-avatar.ts'));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/** The options of the nth mount. */
const mountOptions = (index: number) => mountAvatar.mock.calls[index]?.[1] ?? {};

/** The material of each mount, in order. */
const materials = () => mountAvatar.mock.calls.map(([, options]) => options.material);

describe('Mascot', () => {
  it('mounts the bundled definition, flat and idle, into a square host', () => {
    const { container } = render(<Mascot size={48} color="white" label="Ismou" />);

    const host = container.querySelector('[data-slot="mascot"]') as HTMLElement;
    expect(host.style.width).toBe('48px');
    expect(host.style.height).toBe('48px');
    expect(host.className).toContain('relative');
    expect(mountAvatar).toHaveBeenCalledTimes(1);
    const [mountedHost, options] = mountAvatar.mock.calls[0] ?? [];
    // The library draws into its own element, which the overlay does not share.
    expect(mountedHost).toBe(host.firstElementChild);
    expect(options).toMatchObject({
      color: 'white',
      label: 'Ismou',
      followPointer: true,
      still: false,
      state: 'idle',
      material: 'flat',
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

  it('draws decorative light over the body, pointer-transparent and hidden from assistive tech', () => {
    const { container } = render(<Mascot size={48} />);

    const overlay = container.querySelector('[data-slot="mascot"] > svg') as SVGElement;
    expect(overlay.getAttribute('aria-hidden')).toBe('true');
    expect(overlay.getAttribute('viewBox')).toBe('0 0 100 100');
    expect(overlay.getAttribute('focusable')).toBe('false');
    expect(overlay.getAttribute('class')).toContain('pointer-events-none');
    expect(overlay.getAttribute('class')).toContain('absolute');

    // Everything is clipped to the body's outline: the edge shade, the rim light and the glint.
    const clip = overlay.querySelector('clipPath');
    expect(clip?.querySelector('path')?.getAttribute('d')).toBeTruthy();
    const clipped = overlay.querySelector('g');
    expect(clipped?.getAttribute('clip-path')).toBe(`url(#${clip?.id})`);

    const rim = overlay.querySelector('path[stroke]');
    expect(rim?.getAttribute('fill')).toBe('none');
    expect(rim?.getAttribute('stroke')).toMatch(/^url\(#/);

    const glint = overlay.querySelector('ellipse');
    expect(glint?.getAttribute('transform')).toBe('rotate(-25 34 28)');
    const glintGradient = overlay.querySelector('radialGradient[id*="glint"]');
    expect(glint?.getAttribute('fill')).toBe(`url(#${glintGradient?.id})`);
  });

  it('gives each mascot its own gradients and clip, never sharing an id', () => {
    const { container } = render(
      <div>
        <Mascot size={16} />
        <Mascot size={16} />
      </div>,
    );

    const ids = [...container.querySelectorAll('svg [id]')].map((node) => node.id);
    // Per mascot: a clip, the shade, the rim and the glint.
    expect(ids).toHaveLength(8);
    expect(new Set(ids).size).toBe(8);
    for (const id of ids) expect(id).not.toContain(':');
  });

  it('draws every mascot flat, stills and live alike', () => {
    render(
      <div>
        <Mascot size={16} still />
        <Mascot size={16} />
        <Mascot size={16} />
      </div>,
    );

    expect(materials()).toEqual(['flat', 'flat', 'flat']);
  });
});
