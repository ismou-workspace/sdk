import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppWarnings } from '../../src/entity/app-warnings.tsx';
import { newFirst } from '../../src/entity/consent.tsx';
import { EntityCard } from '../../src/entity/entity-card.tsx';
import { ShareDialog, type ShareDialogProps } from '../../src/entity/share-dialog.tsx';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

const you = { id: 'you', name: 'Ada', email: 'ada@example.com' };
const camille = { id: 'camille', name: 'Camille', email: 'camille@example.com' };
const odile = { id: 'odile', name: 'Odile', email: 'odile@example.com' };

function share(props: Partial<ShareDialogProps<'read' | 'write'>> = {}) {
  const calls = { onAdd: vi.fn(), onLeave: vi.fn(), onRemove: vi.fn() };
  render(
    <ShareDialog<'read' | 'write'>
      open
      onClose={() => {}}
      title="Share “Holidays”"
      you="you"
      entries={[
        { person: you, level: 'owner' },
        { person: camille, level: 'write' },
        { person: odile, level: 'read', inheritedFrom: 'Summer' },
      ]}
      levels={[
        { value: 'read', label: 'View' },
        { value: 'write', label: 'Edit' },
      ]}
      canManage
      search="m"
      onSearchChange={() => {}}
      results={[camille, { id: 'tom', name: 'Tom', email: 'tom@example.com' }]}
      onChangeLevel={() => {}}
      {...calls}
      {...props}
    />,
  );
  return calls;
}

describe('ShareDialog', () => {
  it('adds at the first level by a touch, and never someone who already reaches it', () => {
    const { onAdd } = share();
    expect(screen.queryByRole('button', { name: 'Add Camille' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add Tom' }));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'tom' }), 'read');
  });

  it('says where an inherited access comes from, and leaves it alone', () => {
    share();
    const row = screen.getByText('Through “Summer”').closest('li') as HTMLElement;
    expect(within(row).queryByRole('button')).toBeNull();
    expect(screen.getByRole('button', { name: 'Access of Camille: Edit' })).toBeTruthy();
  });

  it('asks who may not manage before leaving', () => {
    const { onLeave } = share({ you: 'camille', canManage: false });
    expect(screen.queryByRole('searchbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    const question = screen.getByRole('dialog', { name: 'Leave?' });
    fireEvent.click(within(question).getByRole('button', { name: 'Leave' }));
    expect(onLeave).toHaveBeenCalledOnce();
  });
});

describe('newFirst', () => {
  it('puts what an app newly asks for first', () => {
    const right = (id: string, isNew = false) => ({ id, label: id, icon: 'Note', isNew });
    const sorted = newFirst([
      { id: 'people', title: 'People', permissions: [right('find')] },
      { id: 'moments', title: 'Moments', permissions: [right('read'), right('add', true)] },
    ]);
    expect(sorted.map((family) => [family.id, family.permissions.map((p) => p.id)])).toEqual([
      ['moments', ['add', 'read']],
      ['people', ['find']],
    ]);
  });
});

describe('AppWarnings', () => {
  it('says so when there is nothing to say', () => {
    render(<AppWarnings warnings={[]} />);
    expect(screen.getByRole('status').textContent).toBe('Nothing unusual in this app.');
  });
});

describe('EntityCard', () => {
  it('draws its type and what its shape carries', () => {
    const onOpen = vi.fn();
    render(
      <EntityCard
        onOpen={onOpen}
        card={{
          shape: 'file',
          type: 'drive.file',
          typeLabel: 'File',
          name: 'lease.pdf',
          contentType: 'application/pdf',
          size: 240_000,
        }}
      />,
    );
    expect(screen.getByRole('article').textContent).toBe('Filelease.pdf240 kB');
    fireEvent.click(screen.getByRole('button', { name: 'lease.pdf' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
