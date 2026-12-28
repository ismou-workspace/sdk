import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import { IconButton } from '../act/icon-button.tsx';
import { Spinner } from '../feedback/spinner.tsx';
import { cn } from '../lib/cn.ts';
import { Media, type MediaProps } from '../show/media.tsx';

/** What a message takes at most. */
export const MAX_UPLOADS = 10;
export const MAX_UPLOAD_BYTES = 25_000_000;

export interface Joined {
  id: string;
  name: string;
  /** A photo, shown alone. */
  preview?: string;
  /** Anything else: its kind, or the Ismou thing's icon. */
  media?: MediaProps;
  /** Under the name: the thing's type. */
  detail?: string;
  /** Still on its way. */
  busy?: boolean;
}

/** What is joined to a message, seen at once and veiled until it has arrived. */
export function Uploads({
  uploads,
  onRemove,
  className,
}: {
  uploads: readonly Joined[];
  onRemove: (id: string) => void;
  className?: string;
}) {
  const t = useSharedMessages().ui.uploads;
  return (
    <ul className={cn('flex min-w-0 gap-2 overflow-x-auto p-0.5 scrollbar-none', className)}>
      {uploads.map(({ id, name, preview, media, detail, busy }) => (
        <li
          key={id}
          className="relative flex h-18 max-w-60 shrink-0 items-center overflow-hidden rounded-inner bg-mist"
        >
          {preview ? (
            <img src={preview} alt={name} className="size-18 object-cover" />
          ) : (
            <span className="flex min-w-0 items-center gap-3 pr-11 pl-4">
              {busy ? <Spinner /> : media && <Media {...media} size={40} />}
              <span className="min-w-0 text-small">
                <b className="block truncate font-medium">{name}</b>
                {(busy || detail) && (
                  <small className="block truncate text-grey text-small">
                    {busy ? t.sending : detail}
                  </small>
                )}
              </span>
            </span>
          )}
          {preview && busy && (
            <span className="absolute inset-0 grid place-items-center bg-white/60">
              <Spinner label={t.sending} />
            </span>
          )}
          <IconButton
            icon={XIcon}
            label={t.remove(name)}
            weight="bold"
            size="small"
            variant="white"
            onClick={() => onRemove(id)}
            className="absolute top-1 right-1"
          />
        </li>
      ))}
    </ul>
  );
}
