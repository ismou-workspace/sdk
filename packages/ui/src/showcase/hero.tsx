import { cn } from '../lib/cn.ts';
import { Wordmark } from './wordmark.tsx';

export interface HeroProps {
  photo: { src: string; alt: string };
  /** In white, in the calm half of the photo. */
  sentence: string;
  /** The word at the top; a page that already says it leaves it out. */
  word?: boolean;
  className?: string;
}

const inset = 'clamp(28px, 3.4vw, 56px)';

/** A large photo, edge to edge, that opens or closes a page. A soft shade, never a whole veil. */
export function Hero({ photo, sentence, word = true, className }: HeroProps) {
  return (
    <header
      className={cn(
        'relative h-[min(92vh,980px)] min-h-140 overflow-hidden bg-ink text-white phone:h-140',
        className,
      )}
    >
      <img src={photo.src} alt={photo.alt} className="absolute inset-0 size-full object-cover" />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'linear-gradient(#17121f66, #17121f00 40%, #17121f00 65%, #17121f59)',
        }}
      />
      <div className="absolute inset-0 flex flex-col justify-between" style={{ padding: inset }}>
        {word ? <Wordmark size={36} onPhoto /> : <span />}
        <p
          style={{ fontSize: 'clamp(28px, 3.4vw, 50px)', letterSpacing: '-0.04em' }}
          className="max-w-[16em] font-medium text-balance leading-[1.04]"
        >
          {sentence}
        </p>
      </div>
    </header>
  );
}
