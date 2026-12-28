import { Artemis } from '../artemis/artemis.tsx';
import { cn } from '../lib/cn.ts';
import { Wordmark } from './wordmark.tsx';

export type PosterProps = {
  /** Twice as wide as high, instead of upright. */
  wide?: boolean;
  className?: string;
} & (
  | {
      photo: { src: string; alt: string };
      /** One sentence, at the top left. */
      sentence: string;
    }
  /** The strong version: Artemis, giant, on white, and the word. Nothing else. */
  | { photo?: never; sentence?: never }
);

// Everything is measured on its width: a margin of 1/14, the sentence at 14 %, the word at 9.5 %.
const UPRIGHT = { margin: '7.1cqw', sentence: '14cqw', word: 'max(14px, 9.5cqw)' };
const WIDE = { margin: '3cqw', sentence: '7.4cqw', word: 'max(14px, 4.4cqw)' };
/** The strong version's word, larger, over her. */
const STRONG = { left: '4cqw', bottom: '42%' };

/** A photo, a sentence, the word. Nothing else: no address, no button, no slogan. */
export function Poster({ photo, sentence, wide = false, className }: PosterProps) {
  const size = wide ? WIDE : UPRIGHT;
  return (
    <figure
      data-free-corners
      style={{ containerType: 'inline-size' }}
      className={cn(
        'relative overflow-hidden rounded-box',
        wide ? 'aspect-[2/1]' : 'aspect-[2/3]',
        photo ? 'bg-ink text-white' : 'bg-white text-ink shadow-rest',
        className,
      )}
    >
      {photo ? (
        <>
          <img
            src={photo.src}
            alt={photo.alt}
            className="absolute inset-0 size-full object-cover"
          />
          <span
            aria-hidden
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(#17121f66, #17121f00 45%, #17121f00 75%, #17121f40)',
            }}
          />
          <figcaption
            style={{
              left: size.margin,
              right: wide ? '50%' : size.margin,
              top: size.margin,
              fontSize: size.sentence,
              letterSpacing: '-0.05em',
            }}
            className="absolute font-medium text-balance leading-[0.92]"
          >
            {sentence}
          </figcaption>
        </>
      ) : (
        // More than half the frame is her, cut by two edges.
        <span
          aria-hidden
          className={cn(
            'absolute aspect-square',
            wide ? '-right-[8%] -bottom-[45%] w-[68%]' : '-right-[30%] -bottom-[14%] w-[115%]',
          )}
        >
          <Artemis size={720} follows={false} className="size-full!" />
        </span>
      )}
      <span
        className="absolute"
        style={photo ? { left: size.margin, bottom: size.margin } : STRONG}
      >
        <Wordmark size={photo ? size.word : wide ? '9cqw' : '15cqw'} onPhoto={Boolean(photo)} />
      </span>
    </figure>
  );
}
