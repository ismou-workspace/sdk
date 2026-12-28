import { MAX_IMAGE_UPLOAD_BYTES } from '@ismou-workspace/contracts';
import { createTestImage, inspectImage } from '@ismou-workspace/test-kit/images';
import { HTTPException } from 'hono/http-exception';
import { describe, expect, it } from 'vitest';
import { NORMALIZED_IMAGE_TYPE, normalizeImage } from '../src/images/index.ts';

/** The status `normalizeImage` refuses `file` with. */
async function refusalOf(file: Blob, options?: Parameters<typeof normalizeImage>[1]) {
  try {
    await normalizeImage(file, options);
  } catch (error) {
    if (error instanceof HTTPException) return error.status;
    throw error;
  }
  return undefined;
}

describe('normalizeImage', () => {
  it('makes a WebP fitted into 512×512, never enlarged', async () => {
    const large = await normalizeImage(await createTestImage({ width: 1024, height: 768 }));
    expect(large.type).toBe(NORMALIZED_IMAGE_TYPE);
    expect(await inspectImage(large)).toMatchObject({ format: 'webp', width: 512, height: 384 });

    const small = await normalizeImage(
      await createTestImage({ width: 100, height: 50, format: 'webp' }),
    );
    expect(await inspectImage(small)).toMatchObject({ width: 100, height: 50 });
  });

  it('fits another size when asked', async () => {
    const picture = await createTestImage({ width: 400, height: 200 });

    const normalized = await normalizeImage(picture, { maxSide: 100 });

    expect(await inspectImage(normalized)).toMatchObject({ width: 100, height: 50 });
  });

  it('applies the EXIF orientation and strips metadata', async () => {
    // Orientation 6: the camera was turned, the picture is displayed rotated by 90°.
    const photo = await createTestImage({
      width: 200,
      height: 100,
      format: 'jpeg',
      orientation: 6,
    });

    const metadata = await inspectImage(await normalizeImage(photo));

    expect(metadata).toMatchObject({ width: 100, height: 200 });
    expect(metadata.exif).toBeUndefined();
  });

  it('refuses other types, disguised files and oversized pictures', async () => {
    expect(await refusalOf(new File(['hello'], 'notes.txt', { type: 'text/plain' }))).toBe(415);
    expect(await refusalOf(new File(['not an image'], 'a.png', { type: 'image/png' }))).toBe(415);
    const jpeg = await createTestImage({ width: 10, height: 10, format: 'jpeg' });
    const jpegAsPng = new File([await jpeg.arrayBuffer()], 'a.png', { type: 'image/png' });
    expect(await refusalOf(jpegAsPng)).toBe(415);
    const oversized = new File([new Uint8Array(MAX_IMAGE_UPLOAD_BYTES + 1)], 'big.png', {
      type: 'image/png',
    });
    expect(await refusalOf(oversized)).toBe(413);
  });
});
