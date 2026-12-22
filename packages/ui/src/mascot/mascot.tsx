import {
  createMascot,
  type Mascot as MascotPlayer,
  platformDefinition,
  pointerTarget,
} from '@ismou-workspace/mascot';
import { useEffect, useMemo, useRef } from 'react';
import { cn } from '../lib/cn.ts';

/** The mascot's own body (the platform's), in the 0..100 box. */
export const MASCOT_BODY = platformDefinition().body.path;

export interface MascotProps {
  /** Width and height in CSS pixels. */
  size: number;
  /** Body color, any CSS color. Defaults to the primary; pass `white` on painted surfaces. */
  color?: string;
  /** Eye color, any CSS color. Defaults to the page background, so the eyes read as cut-outs. */
  eyeColor?: string;
  /** Accessible name. Empty (the default) marks the mascot decorative. */
  label?: string;
  /** While true, the mascot is thinking: its state while something is being answered. */
  thinking?: boolean;
  /** Eyes follow the pointer anywhere on the page. Defaults to true. */
  followPointer?: boolean;
  /** Draw one fixed pose and never animate (tiny icons, lists). */
  still?: boolean;
  /** The body's outline, a path in the 0..100 box (a form of agent). Defaults to the platform's. */
  body?: string;
  className?: string;
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

// The page's own colour scratch: a hidden probe the browser computes any CSS colour on (a theme
// token, an oklch), and a one-pixel canvas that reads the result back as hex.
let scratch: { probe: HTMLElement; pixel: CanvasRenderingContext2D | null } | undefined;

/**
 * Any CSS colour as the hex the frame model shades from (its ribbons are a ramp of the body's own
 * colour, and only hex can be ramped). Without a canvas, as in tests, the colour as given.
 */
function hexOf(css: string): string {
  if (!scratch) {
    const probe = document.createElement('span');
    probe.hidden = true;
    document.body.append(probe);
    scratch = { probe, pixel: document.createElement('canvas').getContext('2d') };
  }
  const { probe, pixel } = scratch;
  probe.style.color = css;
  const computed = getComputedStyle(probe).color;
  if (!pixel) return css;
  pixel.clearRect(0, 0, 1, 1);
  // Transparent first: a computed colour the canvas doesn't take leaves it so, and the colour is kept.
  pixel.fillStyle = 'rgba(0, 0, 0, 0)';
  pixel.fillStyle = computed;
  pixel.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = pixel.getImageData(0, 0, 1, 1).data;
  if (!alpha) return css;
  return `#${[red, green, blue].map((v) => (v ?? 0).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * The platform's mascot: its candy body (lit from the top-left, with a shadow on its backdrop)
 * drawn frame by frame by `@ismou-workspace/mascot`, its eyes following the pointer, thinking while
 * asked to. The light and shadow are drawn from the same frame as the body, so they follow every
 * motion. Still, or with reduced motion, it draws one pose and does not animate.
 */
export function Mascot({
  size,
  color = 'var(--primary)',
  eyeColor = 'var(--background)',
  label = '',
  thinking = false,
  followPointer = true,
  still = false,
  body,
  className,
}: MascotProps) {
  const host = useRef<HTMLDivElement>(null);
  const definition = useMemo(() => platformDefinition(body), [body]);
  const mascot = useMemo<MascotPlayer>(() => createMascot(definition), [definition]);
  // The latest props, read by the frame loop, so a change never restarts it.
  const latest = useRef({ color, eyeColor, thinking, followPointer, still });
  latest.current = { color, eyeColor, thinking, followPointer, still };

  // Writes one frame into the host, the SVG filling it.
  const paint = (element: HTMLElement, frame: string) => {
    element.innerHTML = frame;
    const svg = element.firstElementChild;
    svg?.setAttribute('width', '100%');
    svg?.setAttribute('height', '100%');
    // A container sizing its icons (`[&_svg:not([class*='size-'])]:size-5`) leaves this one alone.
    svg?.setAttribute('class', 'size-full');
  };

  // An animated mascot draws on every animation frame, until unmounted or made still.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const reduced = window.matchMedia?.(REDUCED_MOTION).matches ?? false;
    if (still || reduced) return;
    const start = performance.now();
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;

    const draw = (now: number) => {
      const current = latest.current;
      const target =
        current.followPointer && pointer
          ? pointerTarget(definition, pointer, element.getBoundingClientRect())
          : null;
      paint(
        element,
        mascot.frame({
          time: (now - start) / 1000,
          now,
          state: current.thinking ? 'thinking' : 'idle',
          target,
          color: hexOf(current.color),
          eyeColor: hexOf(current.eyeColor),
        }),
      );
      frame = requestAnimationFrame(draw);
    };

    const onPointer = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    // The first frame at once, then one per animation frame.
    draw(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointer);
      element.innerHTML = '';
      mascot.reset();
    };
  }, [definition, mascot, still]);

  // A still or reduced-motion mascot draws one pose, again when its colours or state change.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const reduced = window.matchMedia?.(REDUCED_MOTION).matches ?? false;
    if (!still && !reduced) return;
    paint(
      element,
      mascot.frame({
        time: 0,
        now: 0,
        state: thinking ? 'thinking' : 'idle',
        reducedMotion: true,
        color: hexOf(color),
        eyeColor: hexOf(eyeColor),
      }),
    );
  }, [still, thinking, color, eyeColor, mascot]);

  return (
    <div
      ref={host}
      data-slot="mascot"
      data-state={thinking ? 'thinking' : 'idle'}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      className={cn('shrink-0', className)}
      style={{ width: size, height: size }}
    />
  );
}
