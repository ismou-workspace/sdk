import {
  type AcceptedImageType,
  isAcceptedImageType,
  MAX_IMAGE_UPLOAD_BYTES,
} from '@ismou-workspace/contracts';
import { HTTPException } from 'hono/http-exception';
import sharp from 'sharp';
import { uploadTooLarge } from '../upload-limit.middleware.ts';

/*
 * Pictures, normalised on the app's own server before they reach the core storage (which only
 * keeps files). A separate entry point: only the apps that handle pictures load sharp.
 */

/** Every normalised picture is a WebP. */
export const NORMALIZED_IMAGE_TYPE = 'image/webp';

/** Fits avatars, contact photos and thumbnails alike. */
const DEFAULT_MAX_SIDE_PX = 512;

/** What sharp detects for each accepted type: the declared type alone is never trusted. */
const DECODED_FORMATS: Record<AcceptedImageType, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/webp': 'webp',
};

/** 415 for anything that is not an accepted picture. */
export const unsupportedImage = () =>
  new HTTPException(415, {
    message: `Only ${Object.keys(DECODED_FORMATS).join(', ')} images are accepted.`,
  });

export interface NormalizeImageOptions {
  /** Largest width and height, in pixels (512 by default). */
  maxSide?: number;
  /** Largest picture accepted, in bytes (`MAX_IMAGE_UPLOAD_BYTES` by default). */
  maxBytes?: number;
}

/**
 * An accepted picture, auto-rotated, shrunk to fit `maxSide` (never enlarged) and re-encoded as
 * a WebP without any metadata. Anything else, or a file disguised as one, is a 415; a picture
 * over `maxBytes`, a 413.
 */
export async function normalizeImage(
  file: Blob,
  { maxSide = DEFAULT_MAX_SIDE_PX, maxBytes = MAX_IMAGE_UPLOAD_BYTES }: NormalizeImageOptions = {},
): Promise<Blob> {
  if (!isAcceptedImageType(file.type)) throw unsupportedImage();
  if (file.size > maxBytes) throw uploadTooLarge(maxBytes);
  try {
    const image = sharp(await file.arrayBuffer(), { failOn: 'error' });
    const { format } = await image.metadata();
    if (format !== DECODED_FORMATS[file.type]) throw unsupportedImage();
    // sharp strips metadata unless asked to keep it.
    const bytes = await image
      .autoOrient()
      .resize(maxSide, maxSide, { fit: 'inside', withoutEnlargement: true })
      .webp()
      .toBuffer();
    return new Blob([new Uint8Array(bytes)], { type: NORMALIZED_IMAGE_TYPE });
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    throw unsupportedImage();
  }
}
