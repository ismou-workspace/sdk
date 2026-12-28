import * as React from 'react';

/** `idle`: nothing recorded. `starting`: waiting for the microphone. `recording`: it records. */
export type AudioRecorderState = 'idle' | 'starting' | 'recording';

export interface AudioRecorder {
  state: AudioRecorderState;
  /** Seconds recorded so far, for a timer. */
  seconds: number;
  /** The microphone's level while it records, for a waveform (none where browsers can't tell it). */
  analyser: AnalyserNode | undefined;
  /**
   * Asks for the microphone and records; rejects when it is refused or missing. Gives what the
   * microphone hears, released as the recording ends (none when cancelled meanwhile).
   */
  start: () => Promise<MediaStream | undefined>;
  /** Ends the recording: the audio recorded, named for its format (`recording.webm`). */
  stop: () => Promise<File | undefined>;
  /** Ends the recording, throwing it away. */
  cancel: () => void;
}

/** The extension of a recording's format: services read it to know the format. */
function extensionOf(type: string): string {
  if (type.includes('mp4')) return 'mp4';
  if (type.includes('ogg')) return 'ogg';
  return 'webm';
}

/** Taps the microphone for its level; none when the browser can't, the recording goes on. */
function openMeter(
  stream: MediaStream,
): { context: AudioContext; analyser: AnalyserNode } | undefined {
  try {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    void context.resume();
    return { context, analyser };
  } catch {
    return undefined;
  }
}

/** One recording under way: what ends it. */
interface Session {
  stream: MediaStream | undefined;
  recorder: MediaRecorder | undefined;
  meter: { context: AudioContext; analyser: AnalyserNode } | undefined;
  chunks: Blob[];
  cancelled: boolean;
}

/**
 * Records the microphone (`MediaRecorder`): for dictation, a voice message. The browser asks the
 * person for the microphone at the first `start`. Leaving the page ends the recording.
 */
export function useAudioRecorder(): AudioRecorder {
  const [state, setState] = React.useState<AudioRecorderState>('idle');
  const [seconds, setSeconds] = React.useState(0);
  const [analyser, setAnalyser] = React.useState<AnalyserNode>();
  const session = React.useRef<Session | undefined>(undefined);

  const release = React.useCallback((ended: Session) => {
    for (const track of ended.stream?.getTracks() ?? []) track.stop();
    void ended.meter?.context.close();
    if (session.current !== ended) return;
    session.current = undefined;
    setAnalyser(undefined);
    setState('idle');
  }, []);

  const start = React.useCallback(async (): Promise<MediaStream | undefined> => {
    if (session.current) return;
    const current: Session = {
      stream: undefined,
      recorder: undefined,
      meter: undefined,
      chunks: [],
      cancelled: false,
    };
    session.current = current;
    setState('starting');
    try {
      current.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      release(current);
      throw error;
    }
    if (current.cancelled) {
      release(current);
      return;
    }
    current.meter = openMeter(current.stream);
    current.recorder = new MediaRecorder(current.stream);
    current.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) current.chunks.push(event.data);
    };
    current.recorder.start();
    setAnalyser(current.meter?.analyser);
    setSeconds(0);
    setState('recording');
    return current.stream;
  }, [release]);

  const stop = React.useCallback(async (): Promise<File | undefined> => {
    const current = session.current;
    const recorder = current?.recorder;
    if (!current || !recorder) {
      if (current) current.cancelled = true;
      return undefined;
    }
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });
    recorder.stop();
    await stopped;
    release(current);
    const type = recorder.mimeType || 'audio/webm';
    return new File(current.chunks, `recording.${extensionOf(type)}`, { type });
  }, [release]);

  const cancel = React.useCallback(() => {
    const current = session.current;
    if (!current) return;
    current.cancelled = true;
    if (current.recorder?.state === 'recording') current.recorder.stop();
    release(current);
  }, [release]);

  // The timer, while it records.
  React.useEffect(() => {
    if (state !== 'recording') return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(timer);
  }, [state]);

  // Leaving the page ends the recording, and frees the microphone.
  React.useEffect(() => cancel, [cancel]);

  return { state, seconds, analyser, start, stop, cancel };
}
