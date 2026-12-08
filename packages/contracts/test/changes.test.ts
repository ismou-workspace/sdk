import { describe, expect, it } from 'vitest';
import { ChangeReportSchema, LiveTopicSchema, RESERVED_TOPICS } from '../src/changes.ts';
import { CORE_RELAYED_PATHS } from '../src/core-api.ts';

describe('live topics', () => {
  it('are lowercase kebab-case', () => {
    for (const topic of ['labels', 'preferences', 'mail-folders']) {
      expect(LiveTopicSchema.safeParse(topic).success).toBe(true);
    }
    for (const topic of ['Labels', 'mail folders', '-labels', '', 'a'.repeat(41)]) {
      expect(LiveTopicSchema.safeParse(topic).success).toBe(false);
    }
  });

  it('never take the platform’s own query keys', () => {
    for (const topic of RESERVED_TOPICS) {
      expect(LiveTopicSchema.safeParse(topic).success).toBe(false);
    }
  });
});

describe('change reports', () => {
  const entity = {
    kind: 'entity',
    type: 'drive.item',
    ownerId: 'owner',
    id: 'file',
    change: 'updated',
    ancestors: [{ type: 'drive.item', id: 'folder' }],
  } as const;

  it('carry entities and topics', () => {
    const report = {
      changes: [
        entity,
        { kind: 'topic', accountId: 'owner', topic: 'labels' },
        { kind: 'topic', accountId: null, topic: 'settings' },
      ],
    };
    expect(ChangeReportSchema.parse(report)).toEqual(report);
  });

  it('name some entities of a type with a null id', () => {
    expect(ChangeReportSchema.safeParse({ changes: [{ ...entity, id: null }] }).success).toBe(true);
  });

  it('leave access changes to the core', () => {
    const report = { changes: [{ ...entity, change: 'access' }] };
    expect(ChangeReportSchema.safeParse(report).success).toBe(false);
  });

  it('are bounded', () => {
    expect(ChangeReportSchema.safeParse({ changes: [] }).success).toBe(false);
    const many = { changes: Array.from({ length: 501 }, () => entity) };
    expect(ChangeReportSchema.safeParse(many).success).toBe(false);
  });
});

describe('the relay', () => {
  it('serves the stream, never the reports', () => {
    expect(CORE_RELAYED_PATHS).toContain('/api/changes');
    expect(CORE_RELAYED_PATHS).not.toContain('/api/change-reports');
  });
});
