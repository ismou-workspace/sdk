import { vi } from 'vitest';

/**
 * jsdom has no canvas, so the mascot's renderer is replaced by a spy. Use with
 * `vi.mock('open-bot-avatar/dom', () => import('../support/mock-open-bot-avatar.ts'))`.
 */
export const destroy = vi.fn();
export const update = vi.fn();
export const mountAvatar = vi.fn((host: HTMLElement, _options: Record<string, unknown>) => {
  host.dataset.mounted = 'true';
  return { update, destroy };
});
