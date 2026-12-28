import { useSharedMessages } from '@ismou-workspace/translations/react';
import { PauseIcon, PlayIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Waveform } from './waveform.tsx';

/** `1:07`, or `1:02:07`. */
export function playTime(seconds: number): string {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const rest = String(whole % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

export interface PlayerProps {
  src: string;
  kind: 'video' | 'audio';
  name: string;
  /** A sound's shape, 0 to 1. */
  levels?: readonly number[];
  poster?: string;
  className?: string;
}

/** One player for film and sound: play, where it is, how long. A press on the film pauses. */
export function Player({ src, kind, name, levels = [], poster, className }: PlayerProps) {
  const t = useSharedMessages().ui.player;
  const media = React.useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [time, setTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const toggle = () => {
    const element = media.current;
    if (!element) return;
    if (element.paused) void element.play();
    else element.pause();
  };
  const events = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onTimeUpdate: () => setTime(media.current?.currentTime ?? 0),
    onDurationChange: () => setDuration(media.current?.duration ?? 0),
  };
  const done = duration ? Math.min(100, (time / duration) * 100) : 0;
  const Drawing = playing ? PauseIcon : PlayIcon;
  return (
    <div
      data-tint={kind === 'audio' ? 'lilac' : undefined}
      className={cn(
        'relative min-h-0 min-w-0 overflow-hidden rounded-box',
        kind === 'audio' ? 'grid w-full max-w-170 bg-tint-soft px-7 pt-14 pb-25' : 'bg-ink',
        className,
      )}
    >
      {kind === 'video' ? (
        <video
          ref={media}
          src={src || undefined}
          poster={poster}
          aria-label={name}
          playsInline
          onClick={toggle}
          className="size-full object-contain"
          {...events}
        />
      ) : (
        <>
          <audio ref={media} src={src} preload="metadata" {...events} />
          <Waveform levels={levels} className="h-40" />
        </>
      )}
      <div
        data-surface
        className="absolute inset-x-2 bottom-2 flex h-14 items-center gap-3 rounded-inner bg-white pr-5 pl-1.5 text-ink text-small tabular-nums"
      >
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t.pause : t.play}
          className="grid size-11 shrink-0 place-items-center rounded-full hoverable:bg-veil"
        >
          <Drawing aria-hidden weight="fill" className="size-5" />
        </button>
        <span>{playTime(time)}</span>
        <input
          type="range"
          aria-label={t.position}
          aria-valuetext={playTime(time)}
          min={0}
          max={duration || 0}
          step={1}
          value={Math.min(time, duration || 0)}
          onChange={(event) => {
            const next = event.target.valueAsNumber;
            if (media.current) media.current.currentTime = next;
            setTime(next);
          }}
          data-free-corners
          style={{
            // The line a finger starts on is 44 high, the track drawn in it 6.
            background: `linear-gradient(90deg, var(--color-ink) ${done}%, var(--color-track) ${done}%) center / 100% 6px no-repeat`,
          }}
          className="h-11 min-w-0 flex-1 cursor-pointer appearance-none [&::-moz-range-thumb]:size-0 [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:size-0 [&::-webkit-slider-thumb]:appearance-none"
        />
        <span>{playTime(duration)}</span>
      </div>
    </div>
  );
}
