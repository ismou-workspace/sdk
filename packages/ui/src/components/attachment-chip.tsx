import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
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
  /** Where it opens: its name becomes a link there. */
  href?: string;
  /** Still on its way: a spinner, and no link yet. */
  uploading?: boolean;
  /** Takes it off what is being written: a remove button. */
  onRemove?: () => void;
  /** Something went wrong with it (too large, refused): outlined in the danger colour. */
  invalid?: boolean;
  className?: string;
}

/** A file attached to a message: its icon and name, being sent or removable. */
export function AttachmentChip({
  name,
  contentType,
  thumbnailUrl,
  href,
  uploading = false,
  onRemove,
  invalid = false,
  className,
}: AttachmentChipProps) {
  const t = useSharedMessages().ui.attachmentChip;
  const label = <span className="truncate">{name}</span>;
  return (
    <div
      data-slot="attachment-chip"
      aria-invalid={invalid || undefined}
      className={cn(
        'flex h-10 max-w-60 items-center gap-2 rounded-lg border bg-card pr-1 pl-2 text-sm aria-invalid:border-danger',
        !onRemove && 'pr-3',
        className,
      )}
    >
      {uploading ? (
        <Spinner aria-label={t.uploading(name)} className="size-6 p-1" />
      ) : (
        <FileTypeIcon
          kind="file"
          size="sm"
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
          className="flex min-w-0 flex-1 rounded-sm outline-none hover:underline focus-ring"
        >
          {label}
        </a>
      ) : (
        <span className="flex min-w-0 flex-1">{label}</span>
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
