import { z } from 'zod';

/** The six pastels an app, a calendar, a note may take. */
export const TINTS = ['blue', 'coral', 'mint', 'butter', 'peach', 'lilac'] as const;
export const TintSchema = z.enum(TINTS);
export type Tint = z.infer<typeof TintSchema>;

/** What the core gives: the six, and Artemis's own. */
export const LAUNCHER_TINTS = [...TINTS, 'pink'] as const;
export const LauncherTintSchema = z.enum(LAUNCHER_TINTS);
export type LauncherTint = z.infer<typeof LauncherTintSchema>;

/** How something stands, in a badge or a notice. */
export const STATUS_TONES = ['neutral', 'info', 'success', 'warning', 'danger'] as const;
export const StatusToneSchema = z.enum(STATUS_TONES);
export type StatusTone = z.infer<typeof StatusToneSchema>;

/**
 * An icon of the platform's list, (`PLATFORM_ICONS`), by its Phosphor name. On the wire any name
 * passes, and `ui` draws `dot` for one it lacks: an icon never breaks a page.
 */
export const IconNameSchema = z
  .string()
  .max(40)
  .regex(/^[a-z][a-z0-9-]*$/, 'Expected a lowercase kebab-case icon name');

/** The platform's icons: every one has its drawing in `ui`. Add one here, then there. */
// biome-ignore format: a list
export const PLATFORM_ICONS = [
  'address-book', 'apple-logo', 'archive', 'arrow-bend-up-left', 'arrow-bend-up-right',
  'arrow-circle-up', 'arrow-counter-clockwise', 'arrow-down', 'arrow-left', 'arrow-right',
  'arrow-square-out', 'arrow-up', 'arrows-clockwise', 'arrows-left-right', 'at', 'bell',
  'bell-slash', 'book-open', 'briefcase', 'cake', 'calendar-blank', 'calendar-check',
  'calendar-dot', 'calendar-plus', 'camera', 'caret-right', 'chat-circle', 'check',
  'check-circle', 'clipboard', 'clock', 'clock-counter-clockwise', 'cloud', 'code', 'copy',
  'credit-card', 'cube', 'desktop', 'device-mobile', 'device-tablet', 'devices', 'dice-five',
  'dot', 'dots-three', 'download-simple', 'envelope-open', 'envelope-simple', 'eye', 'eye-slash',
  'faders', 'file', 'file-audio', 'file-code', 'file-doc', 'file-image', 'file-pdf', 'file-text',
  'file-video', 'file-xls', 'file-zip', 'fingerprint', 'folder-plus', 'folder-simple',
  'gear-six', 'gift', 'globe', 'google-logo', 'hand', 'hard-drives', 'heart', 'house-line',
  'house-simple', 'identification-card', 'image', 'images', 'info', 'key', 'keyboard',
  'lifebuoy', 'link', 'list-checks', 'lock-open', 'lock-simple', 'magnifying-glass', 'mailbox',
  'map-pin', 'microphone', 'moon', 'music-note', 'note', 'note-pencil', 'number-circle-one',
  'number-circle-three', 'number-circle-two', 'open-ai-logo', 'palette', 'paper-plane-tilt',
  'paperclip', 'password', 'pencil-simple', 'phone', 'plant', 'play', 'plug', 'plugs-connected',
  'plus', 'presentation', 'prohibit', 'push-pin', 'puzzle-piece', 'qr-code', 'question', 'rows',
  'shield-check', 'shield-warning', 'shuffle', 'sign-out', 'sliders-horizontal', 'smiley',
  'sparkle', 'squares-four', 'stack', 'star', 'storefront', 'swap', 'table', 'tag', 'trash',
  'tray', 'upload-simple', 'user', 'user-plus', 'users', 'video-camera', 'wallet', 'warning',
  'warning-circle', 'x',
] as const;
export type PlatformIcon = (typeof PLATFORM_ICONS)[number];
