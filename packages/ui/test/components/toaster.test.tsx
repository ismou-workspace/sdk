import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Toaster, toast } from '../../src/components/toaster.tsx';

afterEach(cleanup);

describe('Toaster', () => {
  it('clears the assistant button on narrow windows: its bottom offset is kept there', async () => {
    render(<Toaster />);
    // Sonner draws its region once there is a toast to show.
    act(() => toast('Saved'));

    const region = await waitFor(() => {
      const found = document.querySelector<HTMLElement>('[data-sonner-toaster]');
      expect(found).not.toBeNull();
      return found as HTMLElement;
    });
    expect(region.style.getPropertyValue('--mobile-offset-bottom')).toBe('6rem');
    // The desktop keeps Sonner's own offset: the button's corner is clear there.
    expect(region.style.getPropertyValue('--offset-bottom')).toBe('24px');
  });
});
