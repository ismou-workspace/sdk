import { describe, expect, it } from 'vitest';
import { ACTIVITY_ACTIONS, ActivityActionSchema, activityNamespace } from '../src/activity.ts';

describe('activity actions', () => {
  it('follow <namespace>:<event>, without duplicates', () => {
    expect(ACTIVITY_ACTIONS).toHaveLength(new Set(ACTIVITY_ACTIONS).size);
    for (const action of ACTIVITY_ACTIONS) {
      expect(ActivityActionSchema.safeParse(action).success).toBe(true);
    }
  });

  it('rejects malformed actions', () => {
    for (const action of ['signed-in', 'Account:signed-in', 'account:signed in', 'a:b:c']) {
      expect(ActivityActionSchema.safeParse(action).success).toBe(false);
    }
  });

  it('extracts the namespace', () => {
    expect(activityNamespace('contacts:contact-created')).toBe('contacts');
  });
});
