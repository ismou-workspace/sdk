import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ButtonGroup } from '../../src/act/button-group.tsx';
import { Notice } from '../../src/feedback/notice.tsx';
import { EditInPlace } from '../../src/input/edit-in-place.tsx';
import { Field } from '../../src/input/field.tsx';
import { PhotoPicker } from '../../src/input/photo-picker.tsx';
import { RecipientField } from '../../src/input/recipient-field.tsx';
import { TypedField } from '../../src/input/typed-field.tsx';
import { TableAnswer } from '../../src/rich/table-answer.tsx';
import { OriginRows } from '../../src/show/origin-rows.tsx';
import { Piece } from '../../src/show/piece.tsx';
import { ProviderSource } from '../../src/show/source.tsx';
import { PersonTiles } from '../../src/views/person-page.tsx';
import { Reader, Split } from '../../src/views/split.tsx';

afterEach(cleanup);

describe('hidden labels', () => {
  it('keeps a field named for readers when its label is hidden', () => {
    const { container } = render(<Field label="Link" hideLabel />);
    const label = container.querySelector('label');
    expect(label?.className).toContain('sr-only');
    expect(screen.getByRole('textbox', { name: 'Link' })).not.toBeNull();
  });

  it('takes a placeholder and an end slot on a typed field', () => {
    render(
      <TypedField
        label="Phone"
        hideLabel
        placeholder="Phone"
        kinds={[{ value: 'mobile', label: 'Mobile' }]}
        kind="mobile"
        onKindChange={() => undefined}
        end={<button type="button">Remove the phone</button>}
      />,
    );
    expect(screen.getByRole('textbox', { name: 'Phone' }).getAttribute('placeholder')).toBe(
      'Phone',
    );
    expect(screen.getByRole('button', { name: 'Remove the phone' })).not.toBeNull();
  });
});

describe('EditInPlace', () => {
  it('indents its help with the text while it is written in', () => {
    render(
      <EditInPlace value="Nadia" label="Name" onKeep={() => undefined} help="As on the card." />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Name: Nadia/ }));
    const help = screen.getByText('As on the card.');
    expect(help.className).toContain('px-[18px]');
    expect(screen.getByRole('textbox', { name: 'Name' }).getAttribute('aria-describedby')).toBe(
      help.id,
    );
  });
});

describe('RecipientField', () => {
  it('shows recipients as chips and its error under the field', () => {
    const onRemove = vi.fn();
    render(
      <RecipientField
        label="To"
        placeholder="Name or email address"
        recipients={[{ id: 'a', label: 'Ana' }]}
        onRemove={onRemove}
        value=""
        onValueChange={() => undefined}
        error="Add at least one recipient."
      />,
    );
    const input = screen.getByRole('textbox', { name: 'To' });
    expect(input.getAttribute('placeholder')).toBe('Name or email address');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Add at least one recipient.').getAttribute('role')).toBe('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Remove Ana' }));
    expect(onRemove).toHaveBeenCalledWith('a');
  });

  it('commits what is written on Enter', () => {
    const onCommit = vi.fn();
    render(
      <RecipientField
        label="To"
        recipients={[]}
        onRemove={() => undefined}
        value=" ana@example.test "
        onValueChange={() => undefined}
        onCommit={onCommit}
      />,
    );
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'To' }), { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledWith('ana@example.test');
  });
});

describe('PhotoPicker', () => {
  it('has no card of its own and offers the pattern and removal', () => {
    const onFace = vi.fn();
    const onRemove = vi.fn();
    const { container } = render(
      <PhotoPicker
        name="Nadia"
        photo="data:image/png;base64,AA"
        onUpload={() => undefined}
        onFace={onFace}
        onRemove={onRemove}
      />,
    );
    expect(container.querySelector('[data-surface]')).toBeNull();
    expect(screen.getByText('Drop an image here')).not.toBeNull();
    expect(screen.getByText('PNG, JPEG or WebP, up to 5 MB')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Generate a pattern' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onFace).toHaveBeenCalled();
    expect(onRemove).toHaveBeenCalled();
  });
});

describe('Notice actions', () => {
  it('draws several actions as links', () => {
    const onAct = vi.fn();
    render(
      <Notice
        tone="warning"
        title="Hidden images"
        action={{ label: 'Show', onAct }}
        actions={[
          { label: 'Always show', onAct },
          { label: 'Edit', href: '/edit' },
        ]}
      >
        Some pictures are hidden.
      </Notice>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Always show' }));
    expect(onAct).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Edit' }).getAttribute('href')).toBe('/edit');
  });
});

describe('Reader and Split on a phone', () => {
  it('shows notices above the title, and hides the title and back button the page carries', () => {
    const onBack = vi.fn();
    render(
      <Split
        list={<p>List</p>}
        onBack={onBack}
        backInPage
        reading={
          <Reader
            title="Quarterly plan"
            titleInPage
            notices={<Notice tone="info">Delayed.</Notice>}
          >
            <p>Body</p>
          </Reader>
        }
      />,
    );
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    const heading = screen.getByRole('heading', { name: 'Quarterly plan' });
    expect(heading.className).toContain('phone:sr-only');
    const notice = screen.getByText('Delayed.');
    expect(heading.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });
});

describe('ButtonGroup and Piece', () => {
  it('stands the buttons on one grey pill', () => {
    render(
      <ButtonGroup aria-label="Actions">
        <button type="button">Star</button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('button', { name: 'Star' }).parentElement?.className).toContain(
      'rounded-control',
    );
  });

  it('is a grey card with its air at the end', () => {
    const { container } = render(<Piece>Map.pdf</Piece>);
    expect(container.firstElementChild?.className).toContain('bg-mist');
  });
});

describe('provider marks', () => {
  it('names the mark of each provider', () => {
    render(
      <>
        <ProviderSource provider="google" label="Google" />
        <ProviderSource provider="nextcloud" label="Nextcloud" />
        <ProviderSource provider="icloud" label="iCloud" />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Google' })).not.toBeNull();
    expect(screen.getByRole('img', { name: 'Nextcloud' })).not.toBeNull();
    expect(screen.getByRole('img', { name: 'iCloud' })).not.toBeNull();
  });

  it('sets origin rows on a card, with the provider mark', () => {
    const { container } = render(
      <OriginRows where="Nextcloud, added today" provider="nextcloud" access="Read and write" />,
    );
    expect(container.querySelector('[data-surface]')).not.toBeNull();
    expect(container.querySelector('svg')).not.toBeNull();
  });
});

describe('PersonTiles and TableAnswer', () => {
  it('lays tiles out at 180 wide at least', () => {
    const { container } = render(
      <PersonTiles>
        <span>Event</span>
      </PersonTiles>,
    );
    expect(container.firstElementChild?.className).toContain('minmax(180px,1fr)');
  });

  it('draws a table flat inside a bubble', () => {
    const { container } = render(
      <TableAnswer flat>
        <p>Rows</p>
      </TableAnswer>,
    );
    expect(container.querySelector('[data-surface]')).toBeNull();
    expect(container.firstElementChild?.className).not.toContain('shadow-rest');
  });
});
