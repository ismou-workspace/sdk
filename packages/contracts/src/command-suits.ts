import { z } from 'zod';

/** What a typed text looks like: a command with `suits` comes first when it does. */
export const COMMAND_SUITS = ['email', 'date', 'sentence'] as const;
export const CommandSuitSchema = z.enum(COMMAND_SUITS);
export type CommandSuit = z.infer<typeof CommandSuitSchema>;

/** The query parameter a command with `accepts: "text"` gets what was typed in. */
export const COMMAND_TEXT_PARAM = 'text';

const EMAIL = /(^|\s)[^\s@]+@[^\s@]+\.\p{L}{2,}(\s|$)/u;
const DATE_WORDS =
  /(^|\s)(today|tonight|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|june|july|august|september|october|november|december|aujourd.hui|demain|ce soir|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)(\s|$)/;
const TIME = /(^|\s)([01]?\d|2[0-3])\s?(:[0-5]\d|h([0-5]\d)?|am|pm)(\s|$)/;
const DAY = /(^|\s)\d{1,2}\/\d{1,2}(\/\d{2,4})?(\s|$)/;

/** The first that fits. The app does the real reading. */
export function textSuit(text: string): CommandSuit | undefined {
  const plain = text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (EMAIL.test(plain)) return 'email';
  const words = plain.split(/\s+/).filter(Boolean).length;
  if (words >= 2 && (DATE_WORDS.test(plain) || TIME.test(plain) || DAY.test(plain))) return 'date';
  return words >= 6 ? 'sentence' : undefined;
}
