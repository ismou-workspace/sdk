import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Attachment } from '../../src/show/attachment.tsx';
import { AttachmentChips } from '../../src/show/attachment-chips.tsx';
import { Chart } from '../../src/show/chart.tsx';
import { OriginRows } from '../../src/show/origin-rows.tsx';
import { Table } from '../../src/show/table.tsx';

afterEach(cleanup);

describe('AttachmentChips', () => {
  it('opens one without opening the line, and counts the others', () => {
    const onOpen = vi.fn();
    const onLine = vi.fn();
    render(
      // biome-ignore lint/a11y/useKeyWithClickEvents: stands for the line around them.
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for the line around them.
      <div onClick={onLine}>
        <AttachmentChips
          onOpen={onOpen}
          attachments={['a', 'b', 'c'].map((id) => ({ id, name: id, kind: 'pdf' as const }))}
        />
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'a' }));
    expect(onOpen).toHaveBeenCalledWith('a');
    expect(onLine).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '1 more attachment' }).textContent).toBe('+1');
  });
});

describe('Attachment', () => {
  it('is removed by its cross', () => {
    const onRemove = vi.fn();
    render(<Attachment name="Budget" kind="spreadsheet" onRemove={onRemove} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Budget' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});

describe('Chart', () => {
  it('gives a bar’s value by the arrows', () => {
    render(
      <Chart
        summary="More in August"
        highlight="b"
        bars={[
          { id: 'a', label: 'July', value: 3 },
          { id: 'b', label: 'August', value: 5 },
        ]}
      />,
    );
    fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowLeft' });
    expect(screen.getByRole('status').textContent).toBe('July : 3');
  });
});

describe('Table and OriginRows', () => {
  it('names rows by their first column', () => {
    render(
      <Table
        label="Power"
        columns={['Power', 'June']}
        rows={[{ id: 'f', name: 'Full', cells: ['1'] }]}
      />,
    );
    expect(screen.getByRole('rowheader', { name: 'Full' })).toBeTruthy();
  });

  it('has no arrow at home', () => {
    render(<OriginRows where="At home" access="Yours" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('titles where it comes from, in the preview’s words', () => {
    render(<OriginRows where="Google" access="Yours" />);
    expect(screen.getByText('Where it comes from')).toBeTruthy();
  });
});
