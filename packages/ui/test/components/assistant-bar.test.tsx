import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AssistantBar, AssistantSurface } from '../../src/components/assistant-bar.tsx';

afterEach(cleanup);

describe('AssistantBar', () => {
  it('says one line, with its button, where the composer would stand', () => {
    render(
      <AssistantSurface>
        <AssistantBar icon={<svg />} action={<button type="button">Connect</button>}>
          Connect to ask Artemis
        </AssistantBar>
      </AssistantSurface>,
    );

    expect(screen.getByText('Connect to ask Artemis')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Connect' })).toBeTruthy();
  });

  it('is a link to a new tab when given an address', () => {
    render(
      <AssistantBar icon={<svg />} href="https://artemis.example.com/">
        Ask Artemis
      </AssistantBar>,
    );

    const link = screen.getByRole('link', { name: 'Ask Artemis' });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
