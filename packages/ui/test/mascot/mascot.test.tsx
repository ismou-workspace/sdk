import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MASCOT_BODY, Mascot } from '../../src/mascot/mascot.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const host = (container: HTMLElement) =>
  container.querySelector('[data-slot="mascot"]') as HTMLElement;

describe('Mascot', () => {
  it('draws the candy body into a square host, filling it', () => {
    const { container } = render(<Mascot size={48} color="white" />);

    const element = host(container);
    expect(element.style.width).toBe('48px');
    expect(element.style.height).toBe('48px');
    const svg = element.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('100%');
    expect(svg?.getAttribute('height')).toBe('100%');
    expect(svg?.innerHTML).toContain('fill="white"');
    // Its light and its shadows are filters on the body's own outline.
    expect(svg?.innerHTML).toContain('<filter');
  });

  it('is decorative unless labelled', () => {
    const { container, rerender } = render(<Mascot size={24} />);
    expect(host(container).getAttribute('aria-hidden')).toBe('true');
    expect(host(container).getAttribute('role')).toBeNull();

    rerender(<Mascot size={24} label="Artemis" />);
    expect(host(container).getAttribute('role')).toBe('img');
    expect(host(container).getAttribute('aria-label')).toBe('Artemis');
    expect(host(container).getAttribute('aria-hidden')).toBeNull();
  });

  it('is thinking while asked to, and draws a different frame', () => {
    const { container, rerender } = render(<Mascot size={32} still />);
    const idle = host(container).innerHTML;
    expect(host(container).getAttribute('data-state')).toBe('idle');

    rerender(<Mascot size={32} still thinking />);
    expect(host(container).getAttribute('data-state')).toBe('thinking');
    expect(host(container).innerHTML).not.toBe(idle);
  });

  it('redraws a still mascot when its colour changes', () => {
    const { container, rerender } = render(<Mascot size={32} still color="#111111" />);
    rerender(<Mascot size={32} still color="#222222" />);
    expect(host(container).innerHTML).toContain('fill="#222222"');
    expect(host(container).innerHTML).not.toContain('fill="#111111"');
  });

  it('animates on every animation frame until unmounted, then stops', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    const { container, unmount } = render(<Mascot size={32} />);
    expect(host(container).querySelector('svg')).not.toBeNull();
    expect(frames).toHaveLength(1);

    frames.shift()?.(performance.now() + 500);
    expect(frames).toHaveLength(1);

    unmount();
    expect(cancel).toHaveBeenCalled();
    expect(frames).toHaveLength(1);
  });

  it('draws one pose and never animates when still', () => {
    const request = vi.spyOn(window, 'requestAnimationFrame');
    render(<Mascot size={16} still />);
    expect(request).not.toHaveBeenCalled();
  });

  it('draws the platform body by default, and another body when given', () => {
    expect(MASCOT_BODY.startsWith('M88.5 50')).toBe(true);
    const platform = render(<Mascot size={16} still />);
    const platformFrame = host(platform.container).innerHTML;
    platform.unmount();
    const square = render(<Mascot size={16} still body="M 10 10 H 90 V 90 H 10 Z" />);
    expect(host(square.container).innerHTML).not.toBe(platformFrame);
  });
});
