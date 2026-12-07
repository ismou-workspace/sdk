import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SourceBadge } from '../../src/components/source-badge.tsx';

afterEach(cleanup);

describe('SourceBadge', () => {
  it('names the site of the page it opens in a new tab', () => {
    render(<SourceBadge href="https://www.example.org/news/1" title="A story" />);
    const link = screen.getByRole('link');

    expect(link.textContent).toBe('example.org');
    expect(link.getAttribute('title')).toBe('A story · example.org');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('only names a source without a page to open', () => {
    render(<SourceBadge label="Calendar" />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Calendar').closest('[data-slot="source-badge"]')).toBeTruthy();
  });
});
