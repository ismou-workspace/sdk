import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExpiringCode } from '../../src/pass/expiring-code.tsx';
import { ExtensionIcon } from '../../src/pass/extension-icon.tsx';
import { InlineAutofill } from '../../src/pass/inline-autofill.tsx';
import { PassLine } from '../../src/pass/line.tsx';
import { PROMPT_STAYS_MS, SavePrompt } from '../../src/pass/save-prompt.tsx';
import { SecretRow } from '../../src/pass/secret-row.tsx';

const writeText = vi.fn(async () => undefined);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
  writeText.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('SecretRow', () => {
  it('is hidden until its eye, and clears the clipboard 30 s after a copy', async () => {
    render(<SecretRow label="Password" value="violin" />);
    expect(screen.queryByText('violin')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Copy Password' }));
    await wait(0);
    expect(writeText).toHaveBeenLastCalledWith('violin');
    expect(screen.queryByText('violin')).toBeNull();
    await wait(30_000);
    expect(writeText).toHaveBeenLastCalledWith('');
    fireEvent.click(screen.getByRole('button', { name: 'Show Password' }));
    expect(screen.getByText('violin')).toBeTruthy();
  });
});

describe('ExpiringCode', () => {
  it('counts the seconds down', async () => {
    vi.setSystemTime(0);
    render(<ExpiringCode label="Code" code="151786" until={19_000} />);
    expect(screen.getByRole('img', { name: '19 seconds left' })).toBeTruthy();
    await wait(16_000);
    expect(screen.getByRole('img', { name: '3 seconds left' })).toBeTruthy();
  });
});

describe('InlineAutofill', () => {
  it('lists once its icon is touched, fills and closes', () => {
    const onFill = vi.fn();
    render(<InlineAutofill suggestions={[{ id: 'a', title: 'Town hall' }]} onFill={onFill} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fill with Ismou Pass' }));
    fireEvent.click(screen.getByRole('button', { name: 'Town hall' }));
    expect(onFill).toHaveBeenCalledWith('a');
    expect(screen.queryByRole('button', { name: 'Town hall' })).toBeNull();
  });
});

describe('SavePrompt', () => {
  it('leaves by itself, unless one is on it', async () => {
    const onLater = vi.fn();
    render(
      <SavePrompt
        name="Pool"
        account="sacha"
        vaults={[{ value: 'own', label: 'Personal' }]}
        vault="own"
        onVaultChange={vi.fn()}
        onSave={vi.fn()}
        onLater={onLater}
        onNever={vi.fn()}
      />,
    );
    fireEvent.pointerEnter(screen.getByRole('dialog'));
    await wait(PROMPT_STAYS_MS);
    expect(onLater).not.toHaveBeenCalled();
    fireEvent.pointerLeave(screen.getByRole('dialog'));
    await wait(PROMPT_STAYS_MS);
    expect(onLater).toHaveBeenCalledOnce();
  });
});

describe('ExtensionIcon', () => {
  it('says how many logins, or that it is locked', () => {
    const { rerender } = render(<ExtensionIcon count={2} />);
    expect(screen.getByRole('img', { name: 'Ismou Pass: 2 logins here' })).toBeTruthy();
    rerender(<ExtensionIcon locked />);
    expect(screen.getByRole('img', { name: 'Ismou Pass: locked' })).toBeTruthy();
  });
});

describe('PassLine', () => {
  it('has its rule above, the first line under a head too', () => {
    const { container } = render(<PassLine label="Username" value="sacha.m" />);
    const line = container.firstElementChild as HTMLElement;
    expect(line.className).toContain('border-t');
    expect(line.className).not.toContain('not-first:');
  });
});
