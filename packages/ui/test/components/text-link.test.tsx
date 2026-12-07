import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TextLink } from '../../src/components/text-link.tsx';

afterEach(cleanup);

describe('TextLink', () => {
  it('opens a new tab when it leads out of the app, discreet when muted', () => {
    render(
      <TextLink href="https://artemis.example.com/" external muted>
        Open in Artemis
      </TextLink>,
    );

    const link = screen.getByRole('link', { name: 'Open in Artemis' });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.className).toContain('text-muted-foreground');
    expect(link.className).not.toContain('font-medium');
  });
});
