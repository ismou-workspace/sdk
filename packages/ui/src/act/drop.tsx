import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { type FileWithPath, useDropzone } from 'react-dropzone';
import { cn } from '../lib/cn.ts';

/** A file to send, with the folders it sits in when a whole folder was dropped or picked. */
export interface PickedFile {
  file: File;
  folders: string[];
}

/** Browsers give `/Photos/a.jpg` for a dropped folder, `Photos/a.jpg` for a picked one. */
export function toPickedFile(file: File): PickedFile {
  const withPath = file as Partial<FileWithPath>;
  const path = withPath.relativePath || withPath.path || file.webkitRelativePath || file.name;
  const segments = path.split('/').filter((segment) => segment !== '' && segment !== '.');
  return { file, folders: segments.slice(0, -1) };
}

export const dropZoneStyles =
  'grid min-h-45 content-center justify-items-center gap-1 rounded-box bg-mist p-7 text-center outline-2 outline-edge outline-dashed -outline-offset-10 transition-[background-color] duration-quick';

export interface DropProps {
  /** Where the files go: "In “August”". Nothing when the title says all there is to say. */
  where?: string;
  /** A file is over it. */
  aimed?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/** The zone that says where a file will go. It shows only when one comes near. */
export function Drop({ where, aimed = false, className, children }: DropProps) {
  const t = useSharedMessages().ui.drop;
  return (
    <div className={cn(dropZoneStyles, aimed && 'bg-tint-soft outline-ink', className)}>
      <b className="font-medium text-subtitle">{t.title}</b>
      {where && <span className="text-small">{where}</span>}
      {children}
    </div>
  );
}

export interface WindowDropProps {
  where: string;
  onDrop: (files: PickedFile[]) => void;
  /** Without the right to add: the zone never shows. */
  disabled?: boolean;
  children: React.ReactNode;
}

/** The whole window takes a file: a zone covers it while one is over it. */
export function WindowDrop({ where, onDrop, disabled = false, children }: WindowDropProps) {
  const [over, setOver] = React.useState(false);
  const { getRootProps } = useDropzone({
    onDrop: (files) => {
      setOver(false);
      onDrop(files.map(toPickedFile));
    },
    onDragEnter: (event) => setOver([...(event.dataTransfer?.types ?? [])].includes('Files')),
    onDragLeave: () => setOver(false),
    noClick: true,
    noKeyboard: true,
    noDragEventsBubbling: false,
    disabled,
  });
  return (
    <div {...getRootProps({ className: 'contents' })}>
      {children}
      {over && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-3 z-window-drop grid rounded-box bg-white/95"
        >
          <Drop where={where} aimed />
        </div>
      )}
    </div>
  );
}

/** The system's picker of files or a folder: render `input` once, call `open` from a button. */
export function useFilePicker({
  onPick,
  directory = false,
  accept,
  multiple = true,
}: {
  onPick: (files: PickedFile[]) => void;
  directory?: boolean;
  accept?: string;
  multiple?: boolean;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  const open = React.useCallback(() => ref.current?.click(), []);
  const input = (
    <input
      ref={ref}
      type="file"
      hidden
      multiple={multiple}
      accept={accept}
      // Not standard, but every current browser picks a folder with it.
      {...(directory ? { webkitdirectory: '' } : {})}
      onChange={(event) => {
        const files = [...(event.currentTarget.files ?? [])];
        // Picking the same files again must fire again.
        event.currentTarget.value = '';
        if (files.length > 0) onPick(files.map(toPickedFile));
      }}
    />
  );
  return { open, input };
}
