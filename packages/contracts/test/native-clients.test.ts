import { describe, expect, it } from 'vitest';
import { NativeSessionRequestSchema, NativeSessionSchema } from '../src/native-clients.ts';

describe('native sessions', () => {
  it('are opened with a session code', () => {
    expect(NativeSessionRequestSchema.parse({ code: 'a-session-code' })).toEqual({
      code: 'a-session-code',
    });
    for (const invalid of [{}, { code: '' }, { code: 'x'.repeat(201) }]) {
      expect(NativeSessionRequestSchema.safeParse(invalid).success).toBe(false);
    }
  });

  it("answer the session's token and until when it lasts", () => {
    const session = { token: 'a-session-token', expiresAt: '2026-12-22T10:00:00.000Z' };
    expect(NativeSessionSchema.parse(session)).toEqual(session);
    expect(NativeSessionSchema.safeParse({ ...session, expiresAt: 'tomorrow' }).success).toBe(
      false,
    );
    expect(NativeSessionSchema.safeParse({ ...session, token: '' }).success).toBe(false);
  });
});
