import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistantPanel } from '../../src/components/assistant-panel.tsx';

afterEach(cleanup);

function renderPanel(open: boolean, props: { primary?: 'green' } = {}) {
  const onClose = vi.fn();
  const { container, rerender } = render(
    <AssistantPanel open={open} onClose={onClose} {...props}>
      <textarea aria-label="Ask" />
    </AssistantPanel>,
  );
  const panel = container.querySelector('[data-slot="assistant-panel"]') as HTMLElement;
  const backdrop = container.querySelector('[data-slot="assistant-panel-backdrop"]') as HTMLElement;
  return {
    onClose,
    panel,
    backdrop,
    rerender: (next: boolean) =>
      rerender(
        <AssistantPanel open={next} onClose={onClose} {...props}>
          <textarea aria-label="Ask" />
        </AssistantPanel>,
      ),
  };
}

describe('AssistantPanel', () => {
  it('stays mounted and hidden while closed, its children kept', () => {
    const { panel } = renderPanel(false);

    expect(panel.hasAttribute('hidden')).toBe(true);
    expect(screen.getByLabelText('Ask')).toBeTruthy();
  });

  it('shows its content over the window, named after the assistant', () => {
    const { panel } = renderPanel(true);

    expect(panel.hasAttribute('hidden')).toBe(false);
    expect(panel.className).toContain('fixed inset-0 z-50');
    expect(screen.getByRole('dialog', { name: 'Assistant' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Ask' })).toBeTruthy();
  });

  it('closes on Escape while open, and only then', () => {
    const { onClose, rerender } = renderPanel(true);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(false);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('is a modal dialog', () => {
    const { panel } = renderPanel(true);

    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-modal')).toBe('true');
  });

  it('takes the focus to its first control when it opens', () => {
    const { rerender } = renderPanel(false);
    const ask = screen.getByLabelText('Ask');
    expect(document.activeElement).not.toBe(ask);

    rerender(true);
    expect(document.activeElement).toBe(ask);
  });

  it('takes the focus to its text, not to a button ahead of it', () => {
    const { rerender } = render(
      <AssistantPanel open={false} onClose={() => {}}>
        <button type="button">Attach</button>
        <textarea aria-label="Ask" />
      </AssistantPanel>,
    );
    rerender(
      <AssistantPanel open onClose={() => {}}>
        <button type="button">Attach</button>
        <textarea aria-label="Ask" />
      </AssistantPanel>,
    );

    expect(document.activeElement).toBe(screen.getByLabelText('Ask'));
  });

  it('does not close on an Escape another layer inside it already used', () => {
    const { onClose } = renderPanel(true);

    // A menu or a dialog inside the panel closes on Escape and prevents its default.
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    event.preventDefault();
    window.dispatchEvent(event);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes on a click on the dimmed page, not on its content', () => {
    const { onClose, backdrop } = renderPanel(true);

    fireEvent.click(screen.getByRole('textbox', { name: 'Ask' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("takes the app's colour on its root, inherited when none is given", () => {
    expect(renderPanel(true, { primary: 'green' }).panel.dataset.primary).toBe('green');
    expect(renderPanel(true).panel.hasAttribute('data-primary')).toBe(false);
  });
});
