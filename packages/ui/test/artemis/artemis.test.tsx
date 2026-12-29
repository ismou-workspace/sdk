import { CalendarBlankIcon } from '@phosphor-icons/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ActionTrace } from '../../src/artemis/action-trace.tsx';
import { Composer, type ComposerProps } from '../../src/artemis/composer.tsx';
import { Confirmation } from '../../src/artemis/confirmation.tsx';
import { ConversationList } from '../../src/artemis/conversation-list.tsx';
import { BranchPager, EditMessage } from '../../src/artemis/messages.tsx';
import { Bubble } from '../../src/artemis/thread.tsx';
import { Uploads } from '../../src/artemis/uploads.tsx';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

function composer(props: Partial<ComposerProps> = {}) {
  const onSend = vi.fn();
  render(<Composer value="hello" onValueChange={() => {}} onSend={onSend} {...props} />);
  return { onSend, field: screen.getByRole('textbox') };
}

describe('Composer', () => {
  it('sends on Enter and breaks the line on Shift and Enter', () => {
    const { onSend, field } = composer();
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledOnce();
  });

  it.each([
    ['nothing is written', { value: ' ' }],
    ['something joined is still arriving', { pending: true }],
    ['she is working', { onStop: () => {} }],
  ])('does not send while %s', (_, props) => {
    const { onSend, field } = composer(props);
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('sends what is joined without a word', () => {
    const { onSend, field } = composer({ value: '', attached: true });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledOnce();
  });
});

describe('Confirmation', () => {
  const props = {
    about: { media: { icon: CalendarBlankIcon }, label: 'Event, in Calendar' },
    title: 'Change “Booster”?',
    changes: [{ label: 'Time', before: '9:00', after: '10:30' }],
    verb: 'Change',
    onAllow: () => {},
    onRefuse: () => {},
  };

  it('strikes what was and names the verb on the button', () => {
    const onAllow = vi.fn();
    const { container } = render(<Confirmation {...props} onAllow={onAllow} />);
    expect(container.querySelector('del')?.textContent).toBe('9:00');
    expect(container.querySelector('ins')?.textContent).toBe('10:30');
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    expect(onAllow).toHaveBeenCalledOnce();
  });

  it('says how it ended instead of offering anything', () => {
    render(<Confirmation {...props} end="refused" />);
    expect(screen.getByRole('status').textContent).not.toBe('');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('messages', () => {
  it('pages between the ways on, not past either end', () => {
    const onSelect = vi.fn();
    render(<BranchPager index={1} count={2} onSelect={onSelect} />);
    const [previous, next] = screen.getAllByRole('button') as HTMLButtonElement[];
    expect(next?.disabled).toBe(true);
    fireEvent.click(previous as HTMLButtonElement);
    expect(onSelect).toHaveBeenCalledWith(0);
  });

  it('gives up an edit on Escape and never sends a blank one', () => {
    const onSend = vi.fn();
    const onCancel = vi.fn();
    render(<EditMessage initial="  " onSend={onSend} onCancel={onCancel} />);
    fireEvent.submit(screen.getByRole('textbox').closest('form') as HTMLFormElement);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(onSend).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe('ConversationList', () => {
  it('puts the main conversation first and opens the one touched', () => {
    const onSelect = vi.fn();
    render(
      <ConversationList
        open
        onClose={() => {}}
        conversations={[
          { id: 'shed', title: 'Shed', detail: 'Monday' },
          { id: 'main', title: 'Artemis', detail: 'Main', main: true },
        ]}
        current="main"
        onSelect={onSelect}
        onNew={() => {}}
        search=""
        onSearchChange={() => {}}
      />,
    );
    const rows = screen.getAllByRole('listitem');
    expect(rows[0]?.textContent).toContain('Artemis');
    fireEvent.click(screen.getByRole('button', { name: /Shed/ }));
    expect(onSelect).toHaveBeenCalledWith('shed');
  });
});

describe('Uploads', () => {
  it('removes the one whose cross is touched', () => {
    const onRemove = vi.fn();
    render(
      <Uploads
        uploads={[
          { id: 'a', name: 'Quote.pdf', busy: true },
          { id: 'b', name: 'Vet' },
        ]}
        onRemove={onRemove}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Vet/ }));
    expect(onRemove).toHaveBeenCalledWith('b');
  });
});

describe('Bubble', () => {
  const actions = [{ id: 'copy', label: 'Copy' }];

  it('puts its "…" beside the bubble, out of the row, on the side of its voice', () => {
    const { container } = render(
      <>
        <Bubble from="me" actions={actions}>
          Mine
        </Bubble>
        <Bubble from="her" actions={actions}>
          Hers
        </Bubble>
      </>,
    );
    const [mine, hers] = Array.from(container.querySelectorAll<HTMLElement>('[data-voice]'));
    const mineMore = mine?.querySelector<HTMLElement>(':scope > span');
    const hersMore = hers?.querySelector<HTMLElement>(':scope > span');
    expect(mineMore?.classList.contains('absolute')).toBe(true);
    expect(mineMore?.classList.contains('right-full')).toBe(true);
    expect(hersMore?.classList.contains('absolute')).toBe(true);
    expect(hersMore?.classList.contains('left-full')).toBe(true);
  });
});

describe('ActionTrace', () => {
  const item = { id: 'a', app: '/calendar.svg', text: 'Moved “Vet”' };

  it('offers each way on', () => {
    const see = vi.fn();
    const undo = vi.fn();
    render(
      <ActionTrace
        items={[
          {
            ...item,
            ways: [
              { kind: 'see', onAct: see },
              { kind: 'undo', onAct: undo },
            ],
          },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(see).toHaveBeenCalledOnce();
    expect(undo).toHaveBeenCalledOnce();
  });

  it('strikes what was taken back and says so', () => {
    const { container } = render(<ActionTrace items={[{ ...item, undone: true }]} />);
    expect(container.querySelector('del')?.textContent).toBe('Moved “Vet”');
    expect(container.textContent).toContain('undone');
  });
});
