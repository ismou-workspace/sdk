import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bar, type BarProps } from '../../src/frame/bar.tsx';

afterEach(cleanup);

function Field(props: Partial<BarProps> & { start?: string }) {
  const [value, setValue] = React.useState(props.start ?? '');
  return <Bar onSubmit={() => {}} {...props} value={value} onValueChange={setValue} />;
}

const field = () => screen.getByRole('textbox', { name: 'Search or ask Artemis' });

describe('Bar', () => {
  it('has a plus at rest and an arrow once writing', () => {
    const onAct = vi.fn();
    const onSubmit = vi.fn();
    render(<Field add={{ label: 'Write', onAct }} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Write' }));
    expect(onAct).toHaveBeenCalledOnce();
    fireEvent.change(field(), { target: { value: 'ch' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ask Artemis' }));
    expect(onSubmit).toHaveBeenCalledWith('ch');
    expect(screen.queryByRole('button', { name: 'Write' })).toBeNull();
  });

  it('has a magnifier with nothing to add, which focuses the field', () => {
    render(<Field />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(document.activeElement).toBe(field());
    fireEvent.change(field(), { target: { value: 'ch' } });
    expect(screen.queryByRole('button', { name: 'Search' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ask Artemis' })).toBeTruthy();
  });

  it('opens on a click and on the shortcuts, not on focus alone', () => {
    const onOpen = vi.fn();
    render(<Field onOpen={onOpen} />);
    fireEvent.focus(field());
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(field());
    fireEvent.keyDown(document.body, { key: '/' });
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true });
    fireEvent.keyDown(document.body, { key: 'j', metaKey: true });
    expect(onOpen.mock.calls.flat()).toEqual(['search', 'search', 'search', 'ask']);
    expect(document.activeElement).toBe(field());
  });

  it('leaves a slash written in another field', () => {
    const onOpen = vi.fn();
    render(
      <>
        <textarea aria-label="Note" />
        <Field onOpen={onOpen} />
      </>,
    );
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Note' }), { key: '/' });
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('says why it cannot be written in', () => {
    render(<Field unavailable="Search isn’t available right now" />);
    const input = screen.getByRole('textbox', { name: 'Search isn’t available right now' });
    expect((input as HTMLInputElement).disabled).toBe(true);
  });
});
