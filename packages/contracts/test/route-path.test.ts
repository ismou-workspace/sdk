import { describe, expect, it } from 'vitest';
import { fillPath } from '../src/route-path.ts';

describe('fillPath', () => {
  it('fills and encodes parameters', () => {
    expect(fillPath('/api/apps/:appId', { appId: 'a/b c' })).toBe('/api/apps/a%2Fb%20c');
    expect(fillPath('/api/accounts/:accountId/permissions', { accountId: 'acc_1' })).toBe(
      '/api/accounts/acc_1/permissions',
    );
  });

  it('leaves parameterless patterns untouched', () => {
    expect(fillPath('/api/apps', {})).toBe('/api/apps');
  });
});
