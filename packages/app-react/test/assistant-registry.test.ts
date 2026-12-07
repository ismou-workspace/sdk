import { ASSISTANT_LIMITS, type PageEntity } from '@ismou-workspace/contracts';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { canFrameAssistant } from '../src/assistant/assistant-framing.ts';
import {
  AssistantActionError,
  AssistantRegistry,
  actionErrorMessage,
} from '../src/assistant/assistant-registry.ts';

const event = (id: string, selected = false): PageEntity => ({
  type: 'calendar.event',
  providerId: 'calendar',
  ownerId: 'account-1',
  id,
  via: null,
  title: `Event ${id}`,
  selected,
});

const showDate = {
  name: 'show_date',
  description: 'Shows a date.',
  inputSchema: { type: 'object' },
};

describe('the assistant registry', () => {
  it('merges the pieces of context in the order they came', () => {
    const registry = new AssistantRegistry();
    const page = Symbol('page');
    const dialog = Symbol('dialog');
    registry.setContext(page, {
      title: 'Week of December 7',
      description: 'The calendar shows a week.',
      entities: [event('1'), event('2')],
    });
    registry.setContext(dialog, {
      title: 'Lunch',
      description: 'An event is open.',
      entities: [event('2', true)],
    });

    expect(registry.pageContext('Calendar')).toEqual({
      title: 'Lunch',
      description: 'The calendar shows a week.\nAn event is open.',
      entities: [event('1'), event('2', true)],
      actions: [],
    });

    registry.setContext(dialog, null);
    expect(registry.pageContext('Calendar').title).toBe('Week of December 7');
    registry.setContext(page, null);
    expect(registry.pageContext('Calendar')).toEqual({
      title: 'Calendar',
      entities: [],
      actions: [],
    });
  });

  it('keeps within the bridge limits, selected entities first', () => {
    const registry = new AssistantRegistry();
    const many = Array.from({ length: ASSISTANT_LIMITS.entities + 5 }, (_, index) =>
      event(String(index), index === ASSISTANT_LIMITS.entities + 4),
    );
    registry.setContext(Symbol('page'), { title: 'x'.repeat(500), entities: many });

    const context = registry.pageContext('Calendar');
    expect(context.title).toHaveLength(ASSISTANT_LIMITS.titleLength);
    expect(context.entities).toHaveLength(ASSISTANT_LIMITS.entities);
    expect(context.entities[0]?.selected).toBe(true);
  });

  it('tells its listeners of each change', () => {
    const registry = new AssistantRegistry();
    const listener = vi.fn();
    const stop = registry.subscribe(listener);

    const id = Symbol('page');
    registry.setContext(id, { title: 'Contacts' });
    const withdraw = registry.addAction(showDate, z.object({}), () => null);
    withdraw();
    registry.setContext(id, null);
    // Removing what is not there changes nothing.
    registry.setContext(id, null);
    stop();
    registry.setContext(id, { title: 'Again' });

    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('lists its actions, a later one taking the name of an earlier one', () => {
    const registry = new AssistantRegistry();
    const first = registry.addAction(showDate, z.object({}), () => 'first');
    registry.addAction({ ...showDate, description: 'Shows a day.' }, z.object({}), () => 'second');
    // The first one withdrawn: the second one stays.
    first();

    expect(registry.pageContext('Calendar').actions).toEqual([
      { ...showDate, description: 'Shows a day.' },
    ]);
  });

  it('runs an action with its input checked', async () => {
    const registry = new AssistantRegistry();
    const run = vi.fn((input: unknown) => ({ shown: (input as { date: string }).date }));
    registry.addAction(showDate, z.object({ date: z.iso.date() }), run);

    await expect(registry.runAction('show_date', { date: '2026-12-14' })).resolves.toEqual({
      shown: '2026-12-14',
    });
    await expect(registry.runAction('show_date', { date: 'tomorrow' })).rejects.toThrow(
      /^Invalid input: date: /,
    );
    await expect(registry.runAction('open_event', {})).rejects.toThrow(
      'The page offers no action `open_event`.',
    );
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('refuses an answer too large to send', async () => {
    const registry = new AssistantRegistry();
    registry.addAction(showDate, z.object({}), () => 'x'.repeat(ASSISTANT_LIMITS.valueBytes));

    await expect(registry.runAction('show_date', {})).rejects.toThrow(
      'The action ran, but its answer is too large to send.',
    );
  });

  it('says why an action failed, briefly', () => {
    expect(actionErrorMessage(new AssistantActionError('No such event.'))).toBe('No such event.');
    expect(actionErrorMessage(new Error('boom'))).toBe('The action failed: boom');
    expect(actionErrorMessage('boom')).toBe('The action failed.');
    expect(actionErrorMessage(new Error('x'.repeat(1000)))).toHaveLength(
      ASSISTANT_LIMITS.errorLength,
    );
  });
});

describe('framing the assistant', () => {
  const core = 'https://ismou.example.com/';

  it('frames it on the same origin, or on the core’s site', () => {
    expect(
      canFrameAssistant('https://drive.example.com/embed', 'https://drive.example.com/x', core),
    ).toBe(true);
    expect(
      canFrameAssistant(
        'https://artemis.ismou.example.com/embed',
        'https://drive.ismou.example.com/',
        core,
      ),
    ).toBe(true);
    expect(
      canFrameAssistant(
        'https://ismou.example.com/apps/artemis/embed',
        'https://ismou.example.com/apps/drive',
        core,
      ),
    ).toBe(true);
    // Local development: every port of localhost is one site.
    expect(
      canFrameAssistant(
        'http://localhost:5175/embed',
        'http://localhost:5173/',
        'http://localhost:4000/',
      ),
    ).toBe(true);
  });

  it('opens it in a new tab across sites or schemes', () => {
    expect(
      canFrameAssistant(
        'https://artemis.other.com/embed',
        'https://drive.ismou.example.com/',
        core,
      ),
    ).toBe(false);
    expect(
      canFrameAssistant(
        'http://artemis.ismou.example.com/embed',
        'https://drive.ismou.example.com/',
        core,
      ),
    ).toBe(false);
    expect(
      canFrameAssistant('https://notismou.example.com/embed', 'https://ismou.example.com/', core),
    ).toBe(false);
    expect(canFrameAssistant('not a url', 'https://ismou.example.com/', core)).toBe(false);
  });
});
