/*
 * Pictures people upload (avatars, contact photos) and that apps derive (thumbnails). Apps
 * normalise them on their own server (`@ismou-workspace/server-kit/images`) before storing them: the core
 * storage only keeps files.
 */

/** Pictures accepted from people: anything else is refused. */
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type AcceptedImageType = (typeof ACCEPTED_IMAGE_TYPES)[number];

/** Largest picture accepted from people. */
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;

export const isAcceptedImageType = (type: string): type is AcceptedImageType =>
  (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(type);
