import { afterEach, describe, expect, it, vi } from 'vitest';
import { documentVisibility } from '../src/document-visibility.ts';

afterEach(() => vi.restoreAllMocks());

describe('documentVisibility', () => {
  it('is visible unless the page is hidden', () => {
    const state = vi.spyOn(document, 'visibilityState', 'get');
    const { visible } = documentVisibility(document);

    state.mockReturnValue('visible');
    expect(visible()).toBe(true);
    state.mockReturnValue('hidden');
    expect(visible()).toBe(false);
  });

  it('tells its followers of each change until they unsubscribe', () => {
    const onChange = vi.fn();
    const unsubscribe = documentVisibility(document).subscribe(onChange);

    document.dispatchEvent(new Event('visibilitychange'));
    unsubscribe();
    document.dispatchEvent(new Event('visibilitychange'));

    expect(onChange).toHaveBeenCalledOnce();
  });
});
