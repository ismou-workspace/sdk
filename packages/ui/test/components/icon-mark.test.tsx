import { ChatCircleIcon } from '@phosphor-icons/react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ColorDot } from '../../src/components/color-dot.tsx';
import { IconMark } from '../../src/components/icon-mark.tsx';

afterEach(cleanup);

describe('IconMark', () => {
  it('holds an icon or a dot on a round tile the size of an avatar, hidden from readers', () => {
    const { container } = render(
      <>
        <IconMark>
          <ChatCircleIcon />
        </IconMark>
        <IconMark>
          <ColorDot color="cyan" />
        </IconMark>
      </>,
    );

    const marks = container.querySelectorAll('[data-slot="icon-mark"]');
    expect(marks).toHaveLength(2);
    for (const mark of marks) {
      expect(mark.getAttribute('aria-hidden')).toBe('true');
      expect(mark.className).toContain('size-10');
      expect(mark.className).toContain('rounded-full');
    }
  });
});
