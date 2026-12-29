import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { List, Row } from '../../src/show/list.tsx';
import { SettingColumns, SettingGroup, SettingRow } from '../../src/show/setting-row.tsx';

afterEach(cleanup);

const pick = { picked: false, choosing: false, onPick: vi.fn() };

describe('Row', () => {
  it('opens by its name, and picks with X or once choosing', () => {
    const onOpen = vi.fn();
    const onPick = vi.fn();
    const { rerender } = render(
      <List>
        <Row title="Note" onOpen={onOpen} selection={{ ...pick, onPick }} />
      </List>,
    );
    const name = screen.getByRole('button', { name: 'Note' });
    fireEvent.click(name);
    expect(onOpen).toHaveBeenCalledOnce();
    fireEvent.keyDown(name, { key: 'x' });
    expect(onPick).toHaveBeenCalledOnce();
    rerender(
      <List>
        <Row title="Note" onOpen={onOpen} selection={{ ...pick, choosing: true, onPick }} />
      </List>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Note' }), { shiftKey: true });
    expect(onPick).toHaveBeenLastCalledWith({ range: true });
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('keeps its actions apart from opening', () => {
    const onOpen = vi.fn();
    render(
      <List>
        <Row title="Note" onOpen={onOpen} actions={<button type="button">Share</button>} />
      </List>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(onOpen).not.toHaveBeenCalled();
  });
});

describe('SettingGroup and SettingColumns', () => {
  it('is a flat card with no rule between its rows', () => {
    const { container } = render(
      <SettingGroup label="Account">
        <SettingRow title="Devices" href="/devices" />
        <SettingRow title="Plan" end="Home" />
      </SettingGroup>,
    );
    const card = container.querySelector('[data-surface]');
    expect(card?.className).toContain('shadow-rest');
    expect(card?.className).not.toContain('shadow-float');
    for (const item of container.querySelectorAll('li')) {
      expect(item.className).not.toContain('border-t');
    }
  });

  it('lays two or more groups in two columns, one group in one centred column', () => {
    const { container, rerender } = render(
      <SettingColumns>
        <SettingGroup label="Mail">
          <SettingRow title="Open a mail" end="Full" />
        </SettingGroup>
        <SettingGroup label="Calendar">
          <SettingRow title="Week starts on" end="Monday" />
        </SettingGroup>
      </SettingColumns>,
    );
    const columns = container.querySelector('.mx-auto');
    expect(columns?.className).toContain('@min-[1101px]:columns-2');
    expect(columns?.className).toContain('max-w-170');
    expect(columns?.children).toHaveLength(2);

    rerender(
      <SettingColumns>
        <SettingGroup label="Mail">
          <SettingRow title="Open a mail" end="Full" />
        </SettingGroup>
      </SettingColumns>,
    );
    const single = container.querySelector('.mx-auto');
    expect(single?.className).toContain('max-w-170');
    expect(single?.className).not.toContain('columns-2');
  });
});

describe('SettingRow', () => {
  it('is a link when it opens a page, a button when it acts, else just a line', () => {
    const onAct = vi.fn();
    render(
      <SettingGroup label="Account">
        <SettingRow title="Devices" href="/devices" />
        <SettingRow title="Delete" danger onAct={onAct} />
        <SettingRow title="Plan" end="Home" />
      </SettingGroup>,
    );
    expect(screen.getByRole('link', { name: /Devices/ }).getAttribute('href')).toBe('/devices');
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onAct).toHaveBeenCalledOnce();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /Plan/ })).toBeNull();
  });
});
