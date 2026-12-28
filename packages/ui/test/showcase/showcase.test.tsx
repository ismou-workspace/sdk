import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Mockup, Poster, SectionHead } from '../../src/showcase/index.ts';

afterEach(cleanup);

const photo = { src: 'cat.jpg', alt: 'A white cat' };

describe('Poster', () => {
  it('holds a photo, a sentence and the word', () => {
    render(<Poster photo={photo} sentence="He came home." />);
    expect(screen.getByRole('img', { name: 'A white cat' })).toBeTruthy();
    expect(screen.getByText('He came home.')).toBeTruthy();
    expect(screen.getByText('ismou').className).toContain('text-white');
  });

  it('is Artemis, giant, with the word in ink without a photo', () => {
    const { container } = render(<Poster />);
    expect(container.querySelector('[data-state]')).toBeTruthy();
    expect(screen.getByText('ismou').className).toContain('text-ink');
  });
});

describe('SectionHead', () => {
  it('lays three columns at most below', () => {
    render(
      <SectionHead
        title="Real life"
        columns={['a', 'b', 'c', 'd'].map((title) => ({ title, text: title }))}
      />,
    );
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
  });
});

describe('Mockup', () => {
  it('shows the app to look at, not to use', () => {
    render(
      <Mockup kind="phone" label="Drive on a phone">
        <button type="button">Add</button>
      </Mockup>,
    );
    const shown = screen.getByRole('img', { name: 'Drive on a phone' });
    expect(shown.querySelector('[inert] button')).toBeTruthy();
  });
});
