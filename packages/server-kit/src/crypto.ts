import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** URL-safe random secret. 32 bytes = 256 bits of entropy. */
export function randomToken(byteLength = 32): string {
  return randomBytes(byteLength).toString('base64url');
}

/** Hash for high-entropy secrets (session tokens, nonces). Never for passwords. */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('base64url');
}

export function constantTimeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}
