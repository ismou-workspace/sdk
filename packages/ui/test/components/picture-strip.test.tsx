import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PictureStrip,
  PictureStripSkeleton,
  type StripPicture,
} from '../../src/components/picture-strip.tsx';

afterEach(cleanup);

const pictures: StripPicture[] = Array.from({ length: 6 }, (_, index) => ({
  id: `picture-${index}`,
  src: `https://pictures.test/${index}.jpg`,
  thumbnailSrc: `https://pictures.test/${index}-small.jpg`,
  title: `Picture ${index}`,
  pageUrl: `https://www.pages.test/${index}`,
}));

describe('PictureStrip', () => {
  it('shows four squares, the last saying how many more there are', () => {
    render(<PictureStrip pictures={pictures} label="Pictures" />);
    const tiles = screen.getAllByRole('button');

    expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual([
      'Picture 0',
      'Picture 1',
      'Picture 2',
      'Picture 3, 2 more',
    ]);
    expect(tiles[3]?.textContent).toBe('+2');
    expect(tiles[0]?.querySelector('img')?.getAttribute('src')).toBe(
      'https://pictures.test/0-small.jpg',
    );
  });

  it('opens a picture in the viewer, whose arrows go through them all', () => {
    render(<PictureStrip pictures={pictures} label="Pictures" />);

    fireEvent.click(screen.getByRole('button', { name: 'Picture 3, 2 more' }));
    expect(screen.getByRole('heading', { name: 'Picture 3' })).toBeTruthy();
    expect(screen.getByText('pages.test')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open its page' }).getAttribute('href')).toBe(
      'https://www.pages.test/3',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Picture 5' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
  });

  it('keeps one wide tile at least, however narrow', () => {
    render(<PictureStrip pictures={pictures} shape="16:9" label="Pictures" />);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button').className).toContain('aspect-video');
  });

  it('stands in for the tiles to come while they load', () => {
    render(<PictureStripSkeleton count={2} shape="5:4" label="Loading pictures" />);

    expect(screen.getByRole('status', { name: 'Loading pictures' }).children).toHaveLength(1);
  });
});
