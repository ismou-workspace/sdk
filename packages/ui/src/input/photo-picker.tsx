import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ShuffleIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '../act/button.tsx';
import { dropZoneStyles } from '../act/drop.tsx';
import { cn } from '../lib/cn.ts';
import { Avatar } from '../show/avatar.tsx';

export const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export interface PhotoPickerProps {
  /** Whose photo: names the face drawn while there is none. */
  name: string;
  /** The photo they have. */
  photo?: string | undefined;
  /** The seed of the face drawn without one. */
  seed?: string | undefined;
  onUpload: (file: File) => void;
  /** Draws another face. */
  onFace?: () => void;
  onRemove?: () => void;
  className?: string;
}

/** What one has, round as it will be seen; where to drop another. The limits are written first. */
export function PhotoPicker({
  name,
  photo,
  seed,
  onUpload,
  onFace,
  onRemove,
  className,
}: PhotoPickerProps) {
  const t = useSharedMessages().ui.photoPicker;
  const [refused, setRefused] = React.useState<string>();
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: Object.fromEntries(PHOTO_TYPES.map((type) => [type, []])),
    maxSize: PHOTO_MAX_BYTES,
    multiple: false,
    noClick: true,
    noKeyboard: true,
    onDrop: (accepted, rejected) => {
      const code = rejected[0]?.errors[0]?.code;
      setRefused(code && (code === 'file-too-large' ? t.tooBig : t.wrongType));
      if (accepted[0]) onUpload(accepted[0]);
    },
  });
  return (
    <div
      className={cn(
        'grid grid-cols-[160px_minmax(0,1fr)] items-center gap-4 phone:grid-cols-1 phone:justify-items-center',
        className,
      )}
    >
      <Avatar name={name} {...(photo && { photo })} {...(seed && { seed })} size={160} labelled />
      <div className="grid gap-3 phone:w-full">
        <div
          {...getRootProps()}
          className={cn(
            dropZoneStyles,
            'min-h-40 gap-3 p-5 phone:w-full',
            isDragActive && 'bg-tint-soft outline-ink',
          )}
        >
          <input {...getInputProps()} />
          <p>{t.drop}</p>
          <Button variant="white" onClick={open}>
            {t.choose}
          </Button>
          <p className="text-small">{t.limits}</p>
        </div>
        {refused && (
          <p role="alert" className="text-coral-ink text-small">
            {refused}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {onFace && (
            <Button variant="mist" icon={ShuffleIcon} onClick={onFace}>
              {t.face}
            </Button>
          )}
          {photo && onRemove && (
            <Button variant="bare" onClick={onRemove}>
              {t.remove}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
