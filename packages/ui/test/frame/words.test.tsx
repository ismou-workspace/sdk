import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Words } from '../../src/frame/words.tsx';

const calendars = [
  { id: 'calendars', label: 'Calendars' },
  { id: 'upcoming', label: 'Upcoming' },
];

describe('Words', () => {
  let animate: ReturnType<typeof vi.fn>;
  let scrollIntoView: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Never settles: the words stay grown while a test looks at them.
    animate = vi.fn(() => ({ finished: new Promise<void>(() => {}) }));
    scrollIntoView = vi.fn();
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate'];
    Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView'];
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  });

  it('moves from the old place when a page remounts for another place of the same app', () => {
    render(<Words places={calendars} current="calendars" />).unmount();
    render(<Words places={calendars} current="upcoming" />);
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it('does not animate across apps, whose places differ', () => {
    render(
      <Words
        places={[
          { id: 'inbox', label: 'Inbox' },
          { id: 'sent', label: 'Sent' },
        ]}
        current="inbox"
      />,
    ).unmount();
    render(<Words places={calendars} current="upcoming" />);
    expect(animate).not.toHaveBeenCalled();
  });

  it('holds the words at their size while they grow, and releases them when they settle', async () => {
    animate.mockReturnValue({ finished: Promise.resolve() });
    const first = render(<Words places={calendars} current="calendars" />);
    first.unmount();
    const second = render(<Words places={calendars} current="upcoming" />);
    const nav = second.container.querySelector('nav') as HTMLElement;
    await waitFor(() => expect(nav.dataset.growing).toBeUndefined());
  });

  it('keeps the words held while they are growing', () => {
    render(<Words places={calendars} current="calendars" />).unmount();
    const { container } = render(<Words places={calendars} current="upcoming" />);
    const nav = container.querySelector('nav') as HTMLElement;
    expect(nav.dataset.growing).toBe('');
  });

  it('brings the current word into view when it changes, and not on other renders', () => {
    const { rerender } = render(<Words places={calendars} current="calendars" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    rerender(<Words places={calendars} current="calendars" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    rerender(<Words places={calendars} current="upcoming" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'nearest', inline: 'nearest' });
  });
});
