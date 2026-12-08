import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';
import { FileTypeIcon } from './file-type-icon.tsx';
import { Spinner } from './spinner.tsx';

export interface AttachmentChipProps {
  /** The file's name. */
  name: string;
  /** Its declared type (`image/png`), for its icon. */
  contentType?: string;
  /** A small picture of it (an image's own), shown as its icon. */
  thumbnailUrl?: string;
  /**
   * Replaces the file's icon: what is attached is no file (an entity, with its kind's icon or
   * its app's).
   */
  icon?: React.ReactNode;
  /** A word after the name, muted: what it is ("Event"). */
  detail?: string;
  /** Where it opens: its name becomes a link there. */
  href?: string;
  /** Still on its way: a spinner, and no link yet. */
  uploading?: boolean;
  /** Takes it off what is being written: a remove button. */
  onRemove?: () => void;
  /** Something went wrong with it (too large, refused): outlined in the danger colour. */
  invalid?: boolean;
  /** `sm`: a small pill, under a row of a list (an email's files, in its `RowSubline`). */
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Something attached to a message: a file, its icon and name, being sent or removable; or an
 * entity, with its own icon and what it is.
 */
export function AttachmentChip({
  name,
  contentType,
  thumbnailUrl,
  icon,
  detail,
  href,
  uploading = false,
  onRemove,
  invalid = false,
  size = 'md',
  className,
}: AttachmentChipProps) {
  const small = size === 'sm';
  const t = useSharedMessages().ui.attachmentChip;
  const label = (
    <>
      <span className="truncate">{name}</span>
      {detail && <span className="shrink-0 text-muted-foreground">{detail}</span>}
    </>
  );
  return (
    <div
      data-slot="attachment-chip"
      aria-invalid={invalid || undefined}
      className={cn(
        'flex min-w-0 items-center border bg-card pr-1 aria-invalid:border-danger',
        small
          ? 'h-7 max-w-48 gap-1.5 rounded-md pl-1.5 text-xs'
          : 'h-10 max-w-60 gap-2 rounded-lg pl-2 text-sm',
        !onRemove && (small ? 'pr-2.5' : 'pr-3'),
        className,
      )}
    >
      {uploading ? (
        <Spinner aria-label={t.uploading(name)} className={small ? 'size-5 p-0.5' : 'size-6 p-1'} />
      ) : icon ? (
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center text-muted-foreground [&_svg:not([class*='size-'])]:size-4"
        >
          {icon}
        </span>
      ) : (
        <FileTypeIcon
          kind="file"
          size={small ? 'xs' : 'sm'}
          contentType={contentType}
          name={name}
          thumbnailUrl={thumbnailUrl}
          fit="center"
        />
      )}
      {href && !uploading ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-w-0 flex-1 gap-1.5 rounded-sm outline-none hover:underline focus-ring"
        >
          {label}
        </a>
      ) : (
        <span className="flex min-w-0 flex-1 gap-1.5">{label}</span>
      )}
      {onRemove && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={t.remove(name)}
          title={t.remove(name)}
          onClick={onRemove}
          className="text-muted-foreground"
        >
          <XIcon />
        </Button>
      )}
    </div>
  );
}
