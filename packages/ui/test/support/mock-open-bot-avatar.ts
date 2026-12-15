import { vi } from 'vitest';

/**
 * jsdom has no canvas, so the mascot's renderer is replaced by a spy. Use with
 * `vi.mock('open-bot-avatar/dom', () => import('../support/mock-open-bot-avatar.ts'))` and
 * `vi.mock('open-bot-avatar/materials/fluffy', () => import('../support/mock-open-bot-avatar.ts'))`.
 */
export const destroy = vi.fn();
export const update = vi.fn();
export const mountAvatar = vi.fn((host: HTMLElement, _options: Record<string, unknown>) => {
  host.dataset.mounted = 'true';
  return { update, destroy };
});

/** The fluffy material, as the mascot names it to the renderer. */
export const fluffy = { name: 'fluffy' };
