import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '../act/button.tsx';
import { dropZoneStyles } from '../act/drop.tsx';
import { cn } from '../lib/cn.ts';
import { Avatar } from '../show/avatar.tsx';
import { Surface } from '../show/surface.tsx';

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
    <Surface
      padding="rows"
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 phone:grid-cols-[minmax(0,1fr)] phone:justify-items-center',
        className,
      )}
    >
      <div className="grid justify-items-center gap-2 p-5">
        <Avatar name={name} {...(photo && { photo })} {...(seed && { seed })} size={160} labelled />
      </div>
      <div
        {...getRootProps()}
        className={cn(
          dropZoneStyles,
          'min-h-40 gap-3 self-stretch rounded-inner p-5 phone:w-full',
          isDragActive && 'bg-tint-soft outline-ink',
        )}
      >
        <input {...getInputProps()} />
        <p>{t.drop}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="white" onClick={open}>
            {t.choose}
          </Button>
          {onFace && (
            <Button variant="white" onClick={onFace}>
              {t.face}
            </Button>
          )}
          {photo && onRemove && (
            <Button variant="white" onClick={onRemove}>
              {t.remove}
            </Button>
          )}
        </div>
        <p className="text-small">{t.limits}</p>
        {refused && (
          <p role="alert" className="text-coral-ink text-small">
            {refused}
          </p>
        )}
      </div>
    </Surface>
  );
}
