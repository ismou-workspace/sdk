import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import { IconButton } from '../act/icon-button.tsx';
import type { Kind } from '../brand/kind-icons.ts';
import { Spinner } from '../feedback/spinner.tsx';
import { cn } from '../lib/cn.ts';
import { KindIcon } from './kind-icon.tsx';

export interface AttachmentProps {
  name: string;
  kind: Kind;
  /** A photo shows itself; anything else its kind and its name. */
  preview?: string | undefined;
  /** It is still being sent. */
  busy?: boolean;
  onRemove: () => void;
  className?: string;
}

/** What is added to a message before it leaves. Several sit in a row that slides. */
export function Attachment({ name, kind, preview, busy, onRemove, className }: AttachmentProps) {
  const t = useSharedMessages().ui.attachment;
  return (
    <div
      className={cn(
        'relative flex h-18 max-w-60 shrink-0 items-center gap-3 overflow-hidden rounded-inner bg-mist',
        className,
      )}
    >
      {preview ? (
        <img data-free-corners src={preview} alt={name} className="size-18 object-cover" />
      ) : (
        <>
          <KindIcon kind={kind} size={40} className="ml-4" />
          <span className="min-w-0 truncate pr-11 font-medium text-small">{name}</span>
        </>
      )}
      {busy && (
        <span className="absolute inset-0 grid place-items-center bg-white/70">
          <Spinner label={name} />
        </span>
      )}
      <IconButton
        icon={XIcon}
        weight="bold"
        variant="white"
        size="small"
        label={t.remove(name)}
        onClick={onRemove}
        className="absolute top-1 right-1"
      />
    </div>
  );
}
