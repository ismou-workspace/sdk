/// <reference path="../assets.d.ts" />
import {
  ARTEMIS_BODY_DATA_URL,
  ARTEMIS_EYES,
  ARTEMIS_GAZES,
  ARTEMIS_VIEW_BOX,
  type ArtemisState,
  type Gaze,
  pointerGaze,
  typingGaze,
} from '@ismou-workspace/mascot';
import portrait from '@ismou-workspace/mascot/artemis.webp';
import * as React from 'react';
import { cn } from '../lib/cn.ts';

export type { ArtemisState };

/** Up to this size her small picture does; beyond it, the large one. */
const SMALL = 64;
/** After a key, how long she keeps her eyes on what is written. */
const WRITING_MS = 1500;

export interface ArtemisProps {
  state?: ArtemisState;
  /** In pixels: 40 in a row, 44 on the bar and beside an answer, 72 on her page. */
  size?: number;
  /** While she listens: how much is written, which her eyes run along. */
  typed?: number;
  /** Waiting, her eyes follow the pointer. */
  follows?: boolean;
  /** What a screen reader calls her; nothing when a button or a name beside her says it. */
  label?: string;
  className?: string;
}

/** Where the pointer draws her eyes, while she waits and nobody is writing. */
function usePointerGaze(element: React.RefObject<HTMLElement | null>, active: boolean) {
  const [gaze, setGaze] = React.useState<Gaze>();
  React.useEffect(() => {
    setGaze(undefined);
    if (!active) return;
    let written = 0;
    const onKey = () => {
      written = Date.now();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || Date.now() - written < WRITING_MS) return;
      const box = element.current?.getBoundingClientRect();
      if (box?.width) setGaze(pointerGaze(box, { x: event.clientX, y: event.clientY }));
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onMove);
    };
  }, [element, active]);
  return gaze;
}

/**
 * Artemis: a picture that never changes shape, and two eyes that move. She is the only thing with
 * volume, with eyes, and with pink.
 */
export function Artemis({
  state = 'waits',
  size = 72,
  typed = 0,
  follows = true,
  label,
  className,
}: ArtemisProps) {
  const element = React.useRef<HTMLSpanElement>(null);
  const pointed = usePointerGaze(element, follows && state === 'waits');
  const gaze = pointed ?? (state === 'listens' ? typingGaze(typed) : ARTEMIS_GAZES[state]);
  const [left, top, width, height] = ARTEMIS_VIEW_BOX.split(' ').map(Number);
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role comes with the label.
    <span
      ref={element}
      data-free-corners
      data-state={state}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size }}
      className={cn('relative inline-block shrink-0 align-middle', className)}
    >
      <img
        src={size > SMALL ? portrait : ARTEMIS_BODY_DATA_URL}
        alt=""
        className="absolute inset-0 size-full"
      />
      <svg
        aria-hidden="true"
        viewBox={ARTEMIS_VIEW_BOX}
        x={left}
        y={top}
        width={width}
        height={height}
        style={{ fontSize: size, filter: ARTEMIS_EYES.shadow }}
        className="absolute inset-0 size-full overflow-visible"
      >
        <g
          fill={ARTEMIS_EYES.colour}
          style={
            state === 'thinks' ? undefined : { transform: `translate(${gaze.x}px, ${gaze.y}px)` }
          }
          className={cn(
            'transition-transform duration-move ease-move',
            state === 'thinks' && 'animate-think',
          )}
        >
          {ARTEMIS_EYES.rects.map((eye) => (
            <rect
              key={eye.x}
              {...eye}
              style={gaze.open < 1 ? { transform: `scaleY(${gaze.open})` } : undefined}
              className={cn(
                'origin-center [transform-box:fill-box]',
                state !== 'asleep' && 'animate-blink',
              )}
            />
          ))}
        </g>
      </svg>
    </span>
  );
}
