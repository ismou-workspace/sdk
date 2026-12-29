import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CameraIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { linkStyles } from '../act/link.tsx';
import { faceSvg } from '../brand/face.ts';
import { CopyButton } from '../input/copy-button.tsx';
import { cn } from '../lib/cn.ts';
import { Surface } from '../show/surface.tsx';

export interface PersonLine {
  id?: string;
  /** What it is, written small over the value. */
  label: string;
  value: string;
  /** `tel:`, `mailto:` or a page. */
  href?: string;
  /** The page opens in a new tab. */
  external?: boolean;
  /** A press on the value, when it is no link. */
  onSelect?: () => void;
  /** The pencil at the end. */
  onEdit?: () => void;
  /** Its field, in place of the line. */
  editor?: React.ReactNode;
  /** `false`: nothing to copy (a line summing up others). */
  copy?: boolean;
}

export interface PersonPageProps {
  name: string;
  photo?: string;
  seed?: string;
  lines: readonly PersonLine[];
  /** Said while there is no line. */
  empty?: string;
  /** A press on the photo changes it. */
  onPortrait?: () => void;
  /** Above the lines: a situation. */
  notice?: React.ReactNode;
  /** At the foot of the lines: what the person is filed under, what can be added. */
  foot?: React.ReactNode;
  /** A value was copied: said by the app. */
  onCopied?: (line: PersonLine) => void;
  /** Below the lines, in the same column. */
  children?: React.ReactNode;
  className?: string;
}

const portrait = 'aspect-[4/5] w-full rounded-box object-cover phone:aspect-[5/4]';

function Value({ line }: { line: PersonLine }) {
  const reach = 'relative block after:absolute after:inset-x-0 after:-inset-y-2';
  if (line.href) {
    return (
      <a
        href={line.href}
        {...(line.external && { target: '_blank', rel: 'noopener noreferrer' })}
        className={cn(linkStyles, reach)}
      >
        <span className="block truncate">{line.value}</span>
      </a>
    );
  }
  if (line.onSelect) {
    return (
      <button type="button" onClick={line.onSelect} className={cn(reach, 'max-w-full text-left')}>
        <span className="block truncate">{line.value}</span>
      </button>
    );
  }
  return <span className="wrap-anywhere whitespace-pre-line">{line.value}</span>;
}

/** The events, emails and files of a person: tiles at 180 wide at least, two a row on a phone. */
export function PersonTiles({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2 phone:grid-cols-2',
        className,
      )}
      {...props}
    />
  );
}

/** A person: the photo large at the left, the lines at the right; above on a phone. */
export function PersonPage({
  name,
  photo,
  seed,
  lines,
  empty,
  onPortrait,
  notice,
  foot,
  onCopied,
  children,
  className,
}: PersonPageProps) {
  const t = useSharedMessages().ui.personPage;
  // Without a photo, the face on its own tint, square.
  const picture = photo ? (
    <img src={photo} alt={t.photo(name)} className={portrait} />
  ) : (
    <img
      src={`data:image/svg+xml,${encodeURIComponent(faceSvg((seed ?? name).trim().normalize('NFC')))}`}
      alt=""
      className={cn(portrait, 'aspect-square')}
    />
  );
  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,340px)_minmax(0,1fr)] items-start gap-7 phone:grid-cols-1 phone:gap-4',
        className,
      )}
    >
      {onPortrait ? (
        <button
          type="button"
          aria-label={t.changePhoto}
          onClick={onPortrait}
          className="relative rounded-box"
        >
          {picture}
          <span
            aria-hidden
            data-free-corners
            className="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-white shadow-float"
          >
            <CameraIcon className="size-5" />
          </span>
        </button>
      ) : (
        picture
      )}
      <div className="grid min-w-0 gap-4">
        {notice}
        <Surface padding="none" elevation="rest" className="px-7 py-3 phone:px-5">
          {lines.length === 0 && empty && <p className="py-4 text-grey">{empty}</p>}
          <dl>
            {lines.map((line) => (
              <div
                key={line.id ?? `${line.label} ${line.value}`}
                className="flex min-h-18 items-center gap-1 not-first:border-line not-first:border-t"
              >
                {line.editor ?? (
                  <>
                    <div className="min-w-0 flex-1">
                      <dt className="text-grey text-small">{line.label}</dt>
                      <dd className="font-medium text-reading">
                        <Value line={line} />
                      </dd>
                    </div>
                    {line.copy !== false && (
                      <CopyButton
                        value={line.value}
                        label={t.copy(line.label)}
                        {...(onCopied && { onCopied: () => onCopied(line) })}
                      />
                    )}
                    {line.onEdit && (
                      <IconButton
                        icon={PencilSimpleIcon}
                        label={t.edit(line.label)}
                        onClick={line.onEdit}
                      />
                    )}
                  </>
                )}
              </div>
            ))}
          </dl>
          {foot && <div className="py-4">{foot}</div>}
        </Surface>
        {children}
      </div>
    </div>
  );
}
