import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ImageAnswer } from '../../src/rich/image-answer.tsx';
import { RichBlock } from '../../src/rich/rich-block.tsx';
import { RichText } from '../../src/rich/rich-text.tsx';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

describe('RichText', () => {
  it('draws a link to a source as its pill, and another as a link', () => {
    render(
      <RichText sources={[{ url: 'https://a.example', name: 'maison' }]}>
        {'Heat [leaves](https://a.example), [more](https://b.example).'}
      </RichText>,
    );
    expect(screen.getByRole('link', { name: /maison/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'leaves' })).toBeNull();
    expect(screen.getByRole('link', { name: 'more' })).toBeTruthy();
  });

  it('shows raw HTML as text', () => {
    const { container } = render(<RichText>{'<img src="x" onerror="alert(1)">'}</RichText>);
    expect(container.querySelector('img')).toBeNull();
  });
});

describe('RichBlock', () => {
  it('shows what she had written when it cannot be drawn', () => {
    render(<RichBlock failed="graph TD">drawing</RichBlock>);
    expect(screen.getByText('graph TD')).toBeTruthy();
    expect(screen.queryByText('drawing')).toBeNull();
  });
});

describe('ImageAnswer', () => {
  it('shows four, the last counting the others, and opens the one touched', () => {
    const images = [1, 2, 3, 4, 5, 6].map((n) => ({
      id: `${n}`,
      src: `${n}.png`,
      alt: `Photo ${n}`,
    }));
    render(<ImageAnswer images={images} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    const last = screen.getByRole('button', { name: /Photo 4.*2/ });
    fireEvent.click(last);
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
