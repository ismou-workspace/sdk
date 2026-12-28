import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { UpdateReview } from '../../src/entity/update-review.tsx';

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

describe('UpdateReview', () => {
  it('says what holds meanwhile and takes either answer', () => {
    const onAccept = vi.fn();
    const onDeny = vi.fn();
    render(
      <UpdateReview
        open
        onClose={() => {}}
        appName="Mail"
        changes={[]}
        added={[]}
        onAccept={onAccept}
        onDeny={onDeny}
      />,
    );
    expect(screen.getByText('Until you decide, Mail keeps its current permissions.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));
    expect(onAccept).toHaveBeenCalled();
    expect(onDeny).toHaveBeenCalled();
  });
});
