import { BAR_LIMITS, type PageEntity } from '@ismou-workspace/contracts';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { canFrameCorePage } from '../src/bar/framing.ts';
import { actionErrorMessage, PageActionError, PageRegistry } from '../src/bar/page-registry.ts';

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

const action = (run: (input: unknown) => unknown, input: z.ZodType = z.object({})) => ({
  action: showDate,
  input,
  run,
});

describe('the page registry', () => {
  it('merges the pieces of context in the order they came', () => {
    const registry = new PageRegistry();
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
      commands: [],
      localSearch: false,
    });

    registry.setContext(dialog, null);
    registry.setContext(page, null);
    expect(registry.pageContext('Calendar').title).toBe('Calendar');
  });

  it('keeps within the bridge limits, selected entities first', () => {
    const registry = new PageRegistry();
    const many = Array.from({ length: BAR_LIMITS.entities + 5 }, (_, index) =>
      event(String(index), index === BAR_LIMITS.entities + 4),
    );
    registry.setContext(Symbol('page'), { title: 'x'.repeat(500), entities: many });

    const context = registry.pageContext('Calendar');
    expect(context.title).toHaveLength(BAR_LIMITS.titleLength);
    expect(context.entities).toHaveLength(BAR_LIMITS.entities);
    expect(context.entities[0]?.selected).toBe(true);
  });

  it('tells its listeners of each change', () => {
    const registry = new PageRegistry();
    const listener = vi.fn();
    const stop = registry.subscribe(listener);

    const id = Symbol('page');
    registry.setContext(id, { title: 'Contacts' });
    registry.addAction(action(() => null))();
    registry.setContext(id, null);
    // Removing what is not there changes nothing.
    registry.setContext(id, null);
    stop();
    registry.setContext(id, { title: 'Again' });

    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('lets a later action take the name of an earlier one', async () => {
    const registry = new PageRegistry();
    const first = registry.addAction(action(() => 'first'));
    registry.addAction(action(() => 'second'));
    first();

    await expect(registry.runAction('show_date', {})).resolves.toEqual({ output: 'second' });
  });

  it('runs an action with its input checked', async () => {
    const registry = new PageRegistry();
    const run = vi.fn((input: unknown) => ({ shown: (input as { date: string }).date }));
    registry.addAction(action(run, z.object({ date: z.iso.date() })));

    await expect(registry.runAction('show_date', { date: '2026-12-14' })).resolves.toEqual({
      output: { shown: '2026-12-14' },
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
    const registry = new PageRegistry();
    registry.addAction(action(() => 'x'.repeat(BAR_LIMITS.valueBytes)));

    await expect(registry.runAction('show_date', {})).rejects.toThrow(
      'The action ran, but its answer is too large to send.',
    );
  });

  it('answers a locked search with nothing, commands included', () => {
    const registry = new PageRegistry();
    registry.setCommands(Symbol('commands'), () => [
      {
        name: 'add',
        icon: 'plus',
        label: 'Add',
        match: () => ({ label: 'Add it' }),
        run: () => undefined,
      },
    ]);
    registry.addSearch(() => () => ({ locked: true }));

    expect(registry.localSearch('x')).toEqual({ locked: true, results: [] });
  });

  it('leaves out a result the bridge would refuse', () => {
    const registry = new PageRegistry();
    registry.addSearch(() => () => ({
      locked: false,
      results: [
        { title: 'Away', path: '//evil.example' },
        { title: 'Here', path: '/here' },
      ],
    }));

    expect(registry.localSearch('x').results).toEqual([
      { title: 'Here', subtitle: null, icon: 'dot', path: '/here' },
    ]);
  });

  it('says why an action failed, briefly', () => {
    expect(actionErrorMessage(new PageActionError('No such event.'))).toBe('No such event.');
    expect(actionErrorMessage(new Error('boom'))).toBe('The action failed: boom');
    expect(actionErrorMessage('boom')).toBe('The action failed.');
    expect(actionErrorMessage(new Error('x'.repeat(1000)))).toHaveLength(BAR_LIMITS.errorLength);
  });
});

describe('framing the core’s page', () => {
  const core = 'https://ismou.example.com/';

  it('frames it on the same origin, or on the core’s site', () => {
    expect(
      canFrameCorePage('https://drive.example.com/bar', 'https://drive.example.com/x', core),
    ).toBe(true);
    expect(canFrameCorePage(`${core}bar`, 'https://drive.ismou.example.com/', core)).toBe(true);
    // Every port of a host is one site.
    expect(
      canFrameCorePage(
        'http://localhost:4000/bar',
        'http://localhost:5173/',
        'http://localhost:4000/',
      ),
    ).toBe(true);
  });

  it('doesn’t across sites or schemes', () => {
    expect(
      canFrameCorePage('https://other.com/bar', 'https://drive.ismou.example.com/', core),
    ).toBe(false);
    expect(
      canFrameCorePage('http://ismou.example.com/bar', 'https://drive.ismou.example.com/', core),
    ).toBe(false);
    expect(canFrameCorePage(`${core}bar`, 'https://notismou.example.com/', core)).toBe(false);
    expect(canFrameCorePage('not a url', core, core)).toBe(false);
  });
});
