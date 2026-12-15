import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { useTypeToFocus } from '../../src/lib/type-to-focus.ts';

afterEach(cleanup);

function Text({ hidden = false, label = 'Ask' }: { hidden?: boolean; label?: string }) {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  useTypeToFocus(ref);
  return (
    <div hidden={hidden}>
      <textarea ref={ref} aria-label={label} />
    </div>
  );
}

/** A key press on the page, with nothing focused. */
const press = (key: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init });

describe('useTypeToFocus', () => {
  it('puts the focus in the text when a character is typed with nothing focused', () => {
    render(<Text />);

    press('a');

    expect(document.activeElement).toBe(screen.getByLabelText('Ask'));
  });

  it('does not take a key that is not a character, nor a shortcut', () => {
    render(<Text />);

    press('Enter');
    press('ArrowDown');
    press('k', { ctrlKey: true });
    press('k', { metaKey: true });

    expect(document.activeElement).not.toBe(screen.getByLabelText('Ask'));
  });

  it('leaves the keys to a field that already has the focus', () => {
    render(
      <>
        <Text />
        <input aria-label="Title" />
      </>,
    );
    const title = screen.getByLabelText('Title');
    title.focus();

    press('a');

    expect(document.activeElement).toBe(title);
  });

  it('does nothing while its text is hidden', () => {
    render(<Text hidden />);

    press('a');

    expect(document.activeElement).not.toBe(screen.getByLabelText('Ask'));
  });

  it('gives the keys to the text inside an open dialog, not to the page’s', () => {
    render(
      <>
        <Text label="Page" />
        <div role="dialog" aria-modal="true">
          <Text label="Panel" />
        </div>
      </>,
    );

    press('a');

    expect(document.activeElement).toBe(screen.getByLabelText('Panel'));
  });

  it('keeps the page’s keys to itself while a dialog without its text is open', () => {
    render(
      <>
        <Text label="Page" />
        <div role="dialog" aria-modal="true">
          <button type="button">Close</button>
        </div>
      </>,
    );

    press('a');

    expect(document.activeElement).not.toBe(screen.getByLabelText('Page'));
  });
});
