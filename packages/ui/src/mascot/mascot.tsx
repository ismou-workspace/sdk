import { type AvatarDefinition, validateAvatar } from 'open-bot-avatar';
import { type MountedAvatar, mountAvatar } from 'open-bot-avatar/dom';
import { useEffect, useId, useMemo, useRef } from 'react';
import { cn } from '../lib/cn.ts';
import definitionJson from './mascot.definition.json';

/** The mascot's own body (the platform's), in the 0..100 box. */
export const MASCOT_BODY = definitionJson.body.path;

const definitions = new Map<string, AvatarDefinition>();

/**
 * The mascot's shape with `body` as its body (the platform's own by default), its eyes the
 * platform's. Checked against the open-bot-avatar contract the first time a body is used.
 */
export function mascotDefinition(body: string = MASCOT_BODY): AvatarDefinition {
  const known = definitions.get(body);
  if (known) return known;
  const result = validateAvatar({ ...definitionJson, body: { path: body } });
  if (!result.ok) throw new Error(`Invalid mascot body: ${result.errors.join('; ')}`);
  definitions.set(body, result.value);
  return result.value;
}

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
  /** Eyes and body follow the pointer anywhere on the page. Defaults to true. */
  followPointer?: boolean;
  /** Draw one fixed pose and never animate (tiny icons, lists). */
  still?: boolean;
  /** The body's outline, a path in the 0..100 box (a form of agent). Defaults to the platform's. */
  body?: string;
  className?: string;
}

/**
 * The platform's mascot: open-bot-avatar drawn idle or thinking, its eyes following the pointer,
 * with light on its edges (a shaded side, a rim light at the top-left, a glint): a near-3D look over
 * the flat body. The library draws the shape and follows prefers-reduced-motion.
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
  const mascot = useRef<MountedAvatar | null>(null);
  // Ids of its own per mascot: a page draws several, each with its gradients. Colons out, for url().
  const id = useId().replace(/:/g, '');
  const bodyId = `mascot-body-${id}`;
  const shadeId = `mascot-shade-${id}`;
  const rimId = `mascot-rim-${id}`;
  const glintId = `mascot-glint-${id}`;
  // An id of its own per mascot: a page draws several, each with its gradient. Colons out, for url().

  const definition = useMemo(() => mascotDefinition(body), [body]);
  const latest = useRef({ color, eyeColor, label, followPointer, thinking });
  latest.current = { color, eyeColor, label, followPointer, thinking };

  // Remounts only when the shape or the still changes: every other option is updated in place.
  useEffect(() => {
    if (!host.current) return;
    const { thinking: state, ...options } = latest.current;
    const mounted = mountAvatar(host.current, {
      definition,
      ...options,
      state: state ? 'thinking' : 'idle',
      material: 'flat',
      still,
      reducedMotion: 'system',
    });
    mascot.current = mounted;
    return () => {
      mounted.destroy();
      mascot.current = null;
    };
  }, [definition, still]);

  useEffect(() => {
    const { thinking: state, ...options } = latest.current;
    mascot.current?.update({ ...options, state: state ? 'thinking' : 'idle' });
  }, [color, eyeColor, label, followPointer, thinking]);

  return (
    <div
      data-slot="mascot"
      className={cn('relative shrink-0', className)}
      style={{ width: size, height: size }}
    >
      {/* Drawn by open-bot-avatar, which replaces what it holds: nothing React renders goes in it. */}
      <div ref={host} className="size-full" />
      {/* The 2.5D light, drawn over the body and clipped to its outline: a shaded edge, a rim
          light along the top-left, a soft glint. The library draws the body underneath. */}
      <svg
        viewBox="0 0 100 100"
        aria-hidden
        focusable="false"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <defs>
          <clipPath id={bodyId}>
            <path d={MASCOT_BODY} />
          </clipPath>
          <radialGradient id={shadeId} cx="0.38" cy="0.34" r="0.72">
            <stop offset="0.55" stopColor="black" stopOpacity="0" />
            <stop offset="1" stopColor="black" stopOpacity="0.3" />
          </radialGradient>
          <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="white" stopOpacity="0.95" />
            <stop offset="0.4" stopColor="white" stopOpacity="0" />
            <stop offset="0.8" stopColor="white" stopOpacity="0" />
            <stop offset="1" stopColor="white" stopOpacity="0.4" />
          </linearGradient>
          <radialGradient id={glintId}>
            <stop offset="0" stopColor="white" stopOpacity="0.6" />
            <stop offset="0.7" stopColor="white" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g clipPath={`url(#${bodyId})`}>
          <rect width="100" height="100" fill={`url(#${shadeId})`} />
          {/* A stroke centred on the outline: only its inner half shows, a light on the edge. */}
          <path d={MASCOT_BODY} fill="none" stroke={`url(#${rimId})`} strokeWidth="8" />
          <ellipse
            cx="34"
            cy="28"
            rx="13"
            ry="7"
            transform="rotate(-25 34 28)"
            fill={`url(#${glintId})`}
          />
        </g>
      </svg>
    </div>
  );
}
