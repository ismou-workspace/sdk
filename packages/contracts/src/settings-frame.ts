import { z } from 'zod';

/* What a `custom` block's page and the Settings page framing it say to each other. */

export const SETTINGS_FRAME_CHANNEL = 'ismou-settings';
export const SETTINGS_FRAME_VERSION = 1;

const envelope = {
  channel: z.literal(SETTINGS_FRAME_CHANNEL),
  version: z.literal(SETTINGS_FRAME_VERSION),
};
const page = z.string().max(100).nullable();

/** Framed page → Settings. */
export const SettingsFrameMessageSchema = z.discriminatedUnion('type', [
  z.object({ ...envelope, type: z.literal('ready') }),
  z.object({ ...envelope, type: z.literal('height'), height: z.int().min(0).max(20_000) }),
  /** It shows another of its pages: Settings keeps it in its address. */
  z.object({ ...envelope, type: z.literal('page'), page }),
  /** A dialog opened: Settings stops scrolling and veils itself. */
  z.object({ ...envelope, type: z.literal('dialog'), open: z.boolean() }),
]);
export type SettingsFrameMessage = z.infer<typeof SettingsFrameMessageSchema>;

/** Settings → framed page. */
export const SettingsHostMessageSchema = z.discriminatedUnion('type', [
  z.object({ ...envelope, type: z.literal('hello'), page }),
  /** The part of the frame on screen. */
  z.object({ ...envelope, type: z.literal('view'), top: z.number(), height: z.number() }),
]);
export type SettingsHostMessage = z.infer<typeof SettingsHostMessageSchema>;
