import { type DestinationStream, type LevelWithSilent, pino } from 'pino';

/** A structured logger writing one JSON line per entry (pino). */
export type Logger = pino.Logger;

export interface LoggerOptions {
  /** Which server writes (`core`, `contacts-api`...), added to every line. */
  name: string;
  level?: LevelWithSilent;
  /** Where lines go. Defaults to stdout; tests pass a stream to read them back. */
  destination?: DestinationStream;
}

/**
 * Header and field paths that must never reach the logs, wherever they appear. Request logging
 * only writes a few chosen fields: this is the safety net for objects logged by hand.
 */
const REDACTED_PATHS = [
  'authorization',
  'cookie',
  'password',
  'secret',
  'clientSecret',
  '*.authorization',
  '*.cookie',
  '*.password',
  '*.secret',
  '*.clientSecret',
  '*.headers.authorization',
  '*.headers.cookie',
  '*.headers["set-cookie"]',
];

/**
 * The logger of a server. Production keeps raw JSON lines (for a log collector); development
 * pipes them through `pino-pretty` (see the `dev` scripts).
 */
export function createLogger({ name, level = 'info', destination }: LoggerOptions): Logger {
  return pino(
    {
      name,
      level,
      redact: { paths: REDACTED_PATHS, censor: '[redacted]' },
      timestamp: pino.stdTimeFunctions.isoTime,
    },
    destination,
  );
}

/** A logger that writes nothing (tests, and code paths that were given none). */
export function createSilentLogger(): Logger {
  return pino({ level: 'silent' });
}
