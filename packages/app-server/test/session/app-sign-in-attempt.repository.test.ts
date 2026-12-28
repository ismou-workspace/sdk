import { createTestDatabase } from '@ismou-workspace/test-kit';
import { describe, expect, it } from 'vitest';
import { platformTables } from '../../src/platform.tables.ts';
import { createAppSignInAttemptRepository } from '../../src/session/app-sign-in-attempt.repository.ts';

const MINUTE_MS = 60 * 1000;

describe('app sign-in attempt repository', () => {
  it('lets an attempt be consumed only once', async () => {
    const attempts = createAppSignInAttemptRepository(await createTestDatabase(platformTables));
    const attempt = {
      state: 'state-1',
      codeVerifier: 'verifier',
      returnPath: '/contacts',
      expiresAt: new Date(Date.now() + MINUTE_MS),
    };
    attempts.create(attempt);
    expect(attempts.consume('state-1')).toEqual(attempt);
    expect(attempts.consume('state-1')).toBeUndefined();
  });
});
