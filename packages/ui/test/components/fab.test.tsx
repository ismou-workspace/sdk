import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Fab } from '../../src/components/fab.tsx';

afterEach(cleanup);

describe('Fab', () => {
  it('is a labelled button of the primary with a plus icon', () => {
    const onClick = vi.fn();
    render(<Fab label="New contact" onClick={onClick} />);

    const fab = screen.getByRole('button', { name: 'New contact' });
    expect(fab.getAttribute('type')).toBe('button');
    expect(fab.getAttribute('title')).toBe('New contact');
    expect(fab.className).toContain('bg-primary');
    expect(fab.querySelector('svg')).not.toBeNull();
    fireEvent.click(fab);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('prints the label when extended, without repeating it in the name', () => {
    render(<Fab label="Enroll an app" extended />);

    const fab = screen.getByRole('button', { name: 'Enroll an app' });
    expect(fab.dataset.extended).toBe('true');
    expect(fab.textContent).toBe('Enroll an app');
  });

  it('can render a link', () => {
    // An empty link, as the router's `<Link>` would be passed: the Fab fills it.
    // biome-ignore lint/a11y/useAnchorContent: the Fab provides the content through `asChild`.
    const emptyLink = <a href="/new" />;
    render(
      <Fab label="New contact" asChild>
        {emptyLink}
      </Fab>,
    );

    const link = screen.getByRole('link', { name: 'New contact' });
    expect(link.getAttribute('href')).toBe('/new');
    expect(link.getAttribute('type')).toBeNull();
    expect(link.querySelector('svg')).not.toBeNull();
  });
});
