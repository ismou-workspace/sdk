import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { buttonStyles } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';
import { Viewer } from '../views/viewer.tsx';

export interface AnswerImage {
  id: string;
  src: string;
  alt: string;
  /** The page it comes from, said under its name. */
  site?: string;
  contentType?: string;
  /** The page it comes from, opened from the viewer. */
  page?: string;
  /** Where it downloads from: offered in the viewer. */
  download?: string;
}

const SHOWN = 4;

/** Four at most in one frame, the last counting the others; each opens large. */
export function ImageAnswer({
  images,
  className,
}: {
  images: readonly AnswerImage[];
  className?: string;
}) {
  const t = useSharedMessages().ui.imageAnswer;
  const common = useSharedMessages().common;
  const [index, setIndex] = React.useState<number | null>(null);
  const [gone, setGone] = React.useState<ReadonlySet<string>>(new Set());
  const shown = images.slice(0, SHOWN);
  const others = images.length - shown.length;
  return (
    <>
      <ul
        className={cn(
          'grid w-full max-w-80 gap-1 overflow-hidden rounded-box',
          shown.length > 1 ? 'grid-cols-2' : 'grid-cols-1',
          className,
        )}
      >
        {shown.map((image, position) => {
          const counts = others > 0 && position === shown.length - 1;
          return (
            <li key={image.id} className={cn(shown.length === 3 && 'first:col-span-2')}>
              <button
                type="button"
                data-free-corners
                aria-label={counts ? t.more(image.alt, others) : image.alt}
                onClick={() => setIndex(position)}
                className={cn(
                  'relative block w-full',
                  shown.length === 3 && position === 0 ? 'aspect-[2/1]' : 'aspect-[4/3]',
                )}
              >
                <img src={image.src} alt="" loading="lazy" className="size-full object-cover" />
                {counts && (
                  <span className="absolute inset-0 grid place-items-center bg-ink/60 font-medium text-white">
                    {t.others(others)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <Viewer
        items={images.map((image) => ({
          id: image.id,
          name: image.alt,
          contentType: image.contentType ?? 'image/*',
          source: image.src,
          ...(image.site && { detail: image.site }),
          onError: () => setGone((ids) => new Set(ids).add(image.id)),
          ...(gone.has(image.id) && {
            body: (
              <div className="grid justify-items-center gap-2 text-center">
                <p className="font-medium">{t.gone}</p>
                <p className="text-grey">{t.goneText}</p>
              </div>
            ),
          }),
          tools: (
            <>
              {image.page && (
                <a
                  href={image.page}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={buttonStyles({ variant: 'mist', size: 'small' })}
                >
                  {t.openPage}
                </a>
              )}
              {image.download && (
                <a
                  href={image.download}
                  download={image.alt}
                  className={buttonStyles({ variant: 'mist', size: 'small' })}
                >
                  {common.download}
                </a>
              )}
            </>
          ),
        }))}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setIndex(null)}
      />
    </>
  );
}
