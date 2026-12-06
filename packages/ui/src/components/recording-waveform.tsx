import * as React from 'react';
import { cn } from '../lib/cn.ts';

/** A bar and the gap after it, in pixels (`w-0.5`, `gap-0.5`). */
const BAR_STEP_PX = 4;

/** One level per bar, this often: the bars on screen show that much of the recording each. */
const SAMPLE_MS = 60;

/** The most levels kept: more than the widest waveform shows. */
const MAX_SAMPLES = 1000;

/** The microphone's loudness, from 0 to 1, from its latest samples. */
function levelOf(analyser: AnalyserNode | undefined): number {
  if (!analyser) return 0;
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let sum = 0;
  for (const value of data) {
    const sample = (value - 128) / 128;
    sum += sample * sample;
  }
  const rms = Math.sqrt(sum / data.length);
  // Speech is quiet: louder bars read better.
  return Math.min(1, (rms * 4) ** 0.7);
}

/** `1:05`. */
const timerOf = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export interface RecordingWaveformProps {
  /** The microphone's level (`useAudioRecorder`'s); without it, the bars stay flat. */
  analyser: AnalyserNode | undefined;
  /** Seconds recorded, shown as a timer. */
  seconds: number;
  /** Recorded, its result awaited (a transcription): the bars freeze, faded. */
  paused?: boolean;
  /** Read by screen readers: "Recording", "Transcribing". */
  label: string;
  className?: string;
}

/**
 * A recording under way: a pulsing dot, the microphone's level as bars scrolling from the right
 * (as many as the room allows), and the time recorded.
 */
export function RecordingWaveform({
  analyser,
  seconds,
  paused = false,
  label,
  className,
}: RecordingWaveformProps) {
  const barsRef = React.useRef<HTMLDivElement>(null);
  const [slots, setSlots] = React.useState(0);
  const samplesRef = React.useRef<number[]>([]);
  const [samples, setSamples] = React.useState<readonly number[]>([]);

  // As many bars as fit.
  React.useEffect(() => {
    const bars = barsRef.current;
    if (!bars) return;
    const fit = () =>
      setSlots(Math.max(1, Math.floor((bars.clientWidth + BAR_STEP_PX / 2) / BAR_STEP_PX)));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(bars);
    return () => observer.disconnect();
  }, []);

  // A level at a steady pace while it records; paused, the bars stay as they were.
  React.useEffect(() => {
    if (paused) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < SAMPLE_MS) return;
      last = now;
      const kept = samplesRef.current;
      kept.push(levelOf(analyser));
      if (kept.length > MAX_SAMPLES) kept.splice(0, kept.length - MAX_SAMPLES);
      setSamples(kept.slice());
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [analyser, paused]);

  const shown = samples.slice(-slots);
  const levels = [...Array.from({ length: Math.max(0, slots - shown.length) }, () => 0), ...shown];

  return (
    <div
      data-slot="recording-waveform"
      role="status"
      aria-label={label}
      className={cn(
        'flex h-8 min-w-0 flex-1 items-center gap-2',
        paused && 'opacity-60',
        className,
      )}
    >
      <span
        className={cn(
          'size-1.5 shrink-0 rounded-full',
          paused
            ? 'bg-muted-foreground'
            : 'animate-pulse bg-destructive motion-reduce:animate-none',
        )}
      />
      <div
        ref={barsRef}
        aria-hidden="true"
        className="flex h-6 min-w-0 flex-1 items-center justify-end gap-0.5 overflow-hidden"
      >
        {levels.map((level, index) => (
          <span
            // Bars are places, not samples: each keeps its place as the levels scroll through.
            key={index}
            className={cn(
              'w-0.5 shrink-0 rounded-full',
              paused ? 'bg-muted-foreground' : 'bg-foreground/60',
            )}
            // The level is data: its height can't be a class.
            style={{ height: `${Math.round(12 + level * 88)}%` }}
          />
        ))}
      </div>
      <span className="shrink-0 font-mono text-muted-foreground text-xs tabular-nums">
        {timerOf(seconds)}
      </span>
    </div>
  );
}
