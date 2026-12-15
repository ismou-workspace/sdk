import { type AvatarDefinition, validateAvatar } from 'open-bot-avatar';
import { type MountedAvatar, mountAvatar } from 'open-bot-avatar/dom';
import { fluffy } from 'open-bot-avatar/materials/fluffy';
import { useEffect, useMemo, useRef } from 'react';
import { cn } from '../lib/cn.ts';
import definitionJson from './mascot.definition.json';

/** The mascot's own body (the platform's), in the 0..100 box. */
export const MASCOT_BODY = definitionJson.body.path;

/**
 * How many fluffy mascots may be drawn live at once on a page: each paints with WebGL, so the
 * ones beyond draw flat (stills always do).
 */
export const FLUFFY_MASCOT_LIMIT = 14;

let liveFluffy = 0;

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
 * The platform's mascot: open-bot-avatar drawn with the fluffy material, idle or thinking, its
 * eyes following the pointer. The library draws the shape and follows prefers-reduced-motion.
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
  const definition = useMemo(() => mascotDefinition(body), [body]);
  const latest = useRef({ color, eyeColor, label, followPointer, thinking });
  latest.current = { color, eyeColor, label, followPointer, thinking };

  // Remounts only when the shape or the still changes: every other option is updated in place.
  useEffect(() => {
    if (!host.current) return;
    const fur = !still && liveFluffy < FLUFFY_MASCOT_LIMIT;
    if (fur) liveFluffy += 1;
    const { thinking: state, ...options } = latest.current;
    const mounted = mountAvatar(host.current, {
      definition,
      ...options,
      state: state ? 'thinking' : 'idle',
      material: fur ? fluffy : 'flat',
      still,
      reducedMotion: 'system',
    });
    mascot.current = mounted;
    return () => {
      mounted.destroy();
      mascot.current = null;
      if (fur) liveFluffy -= 1;
    };
  }, [definition, still]);

  useEffect(() => {
    const { thinking: state, ...options } = latest.current;
    mascot.current?.update({ ...options, state: state ? 'thinking' : 'idle' });
  }, [color, eyeColor, label, followPointer, thinking]);

  return (
    <div
      ref={host}
      data-slot="mascot"
      className={cn('shrink-0', className)}
      style={{ width: size, height: size }}
    />
  );
}
