import { describe, expect, it } from 'vitest';
import { sanitizeReturnPath } from '../src/return-path.ts';

describe('sanitizeReturnPath', () => {
  it('keeps relative paths with query and hash', () => {
    expect(sanitizeReturnPath('/oauth/authorize?client_id=a&state=b#x')).toBe(
      '/oauth/authorize?client_id=a&state=b#x',
    );
  });

  it.each([
    null,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
  ])('falls back for %s', (value) => {
    expect(sanitizeReturnPath(value, '/home')).toBe('/home');
  });
});
