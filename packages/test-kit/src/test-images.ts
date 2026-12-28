import sharp from 'sharp';

/*
 * Pictures for tests, made and read back with sharp. A separate entry point
 * (`@ismou-workspace/test-kit/images`): only the suites that handle pictures load sharp.
 */

export interface TestImageOptions {
  width: number;
  height: number;
  format?: 'png' | 'jpeg' | 'webp';
  /** EXIF orientation written into the file (JPEG). */
  orientation?: number;
}

/** A plain image, generated on the fly. */
export async function createTestImage({
  width,
  height,
  format = 'png',
  orientation,
}: TestImageOptions): Promise<File> {
  let image = sharp({ create: { width, height, channels: 3, background: '#6f9cf2' } });
  if (orientation) image = image.withMetadata({ orientation });
  const bytes = await image.toFormat(format).toBuffer();
  return new File([new Uint8Array(bytes)], `picture.${format}`, { type: `image/${format}` });
}

/** What sharp reads back from a picture, or from a response serving one. */
export async function inspectImage(source: Blob | Response) {
  return sharp(Buffer.from(await source.arrayBuffer())).metadata();
}
