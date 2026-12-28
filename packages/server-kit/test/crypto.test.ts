import { describe, expect, it } from 'vitest';
import { constantTimeEqual, randomToken, sha256 } from '../src/crypto.ts';

describe('crypto helpers', () => {
  it('generates unique url-safe tokens', () => {
    const token = randomToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(token);
  });

  it('hashes as unpadded base64url SHA-256', () => {
    // SHA-256 of the empty string.
    expect(sha256('')).toBe('47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU');
    expect(sha256('secret')).not.toBe(sha256('other'));
  });

  it('compares in constant time', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true);
    expect(constantTimeEqual('abc', 'abd')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
  });
});
