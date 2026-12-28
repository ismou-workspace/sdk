import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Dialog } from '../../src/feedback/dialog.tsx';

// jsdom knows the element, not its methods.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

describe('Dialog', () => {
  it('asks its question, and Escape closes it', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Delete it?">
        No way back.
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Delete it?' });
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('can be closed by a button when it takes the whole screen of a phone', () => {
    const onClose = vi.fn();
    render(
      <Dialog open full onClose={onClose} title="New email">
        Words.
      </Dialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('is nothing while closed', () => {
    render(<Dialog open={false} onClose={vi.fn()} title="Delete it?" />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
