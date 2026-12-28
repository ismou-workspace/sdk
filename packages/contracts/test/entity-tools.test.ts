import { describe, expect, it } from 'vitest';
import { ApiErrorBodySchema } from '../src/api-error.ts';
import { modelToolName } from '../src/entity-tools.ts';
import { ToolCallSchema, ToolResultSchema } from '../src/tool-calls.ts';

describe('tools', () => {
  it('are named after their type’s namespace for the model', () => {
    expect(modelToolName('calendar.event', 'schedule')).toBe('calendar_schedule');
    expect(modelToolName('artemis-lab.note', 'add')).toBe('artemis_lab_add');
  });

  it('are called with what was agreed to, and nothing else', () => {
    expect(ToolCallSchema.safeParse({ input: {}, confirmed: true }).success).toBe(true);
    expect(ToolCallSchema.safeParse({ input: {}, confirmed: false }).success).toBe(false);
    expect(ToolCallSchema.safeParse({ input: {}, ref: 'x' }).success).toBe(false);
  });

  it('answer how to undo the call', () => {
    const result = { undo: { tool: 'trash', entity: 'e1', input: {} }, message: 'Done.' };
    expect(ToolResultSchema.parse(result)).toEqual(result);
  });

  it('ask before doing more than they declare', () => {
    const body = { error: { message: 'It invites people.', needs: 'invite' } };
    expect(ApiErrorBodySchema.parse(body)).toEqual(body);
  });
});
