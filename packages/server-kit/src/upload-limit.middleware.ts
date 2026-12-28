import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';

/** Room for the multipart envelope around a file (boundaries, part headers, other fields). */
const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

/** 413 for a file over `maxBytes`, with `message` or a plain "limited to N MB". */
export function uploadTooLarge(maxBytes: number, message?: string): HTTPException {
  return new HTTPException(413, {
    message: message ?? `Files are limited to ${maxBytes / (1024 * 1024)} MB.`,
  });
}

/**
 * Refuses a multipart upload whose body could not hold a file of at most `maxBytes`, before
 * reading it. The handler still checks the file itself, which the envelope's room may hide.
 */
export function limitUploadSize(maxBytes: number, message?: string) {
  return bodyLimit({
    maxSize: maxBytes + MULTIPART_OVERHEAD_BYTES,
    onError: () => {
      throw uploadTooLarge(maxBytes, message);
    },
  });
}
