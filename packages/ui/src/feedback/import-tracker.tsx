import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CheckIcon, WarningIcon } from '@phosphor-icons/react';
import * as React from 'react';
import type { Kind } from '../brand/kind-icons.ts';
import { cn } from '../lib/cn.ts';
import { KindIcon } from '../show/kind-icon.tsx';
import { Ring } from './ring.tsx';

export interface ImportedFile {
  id: string;
  name: string;
  kind: Kind;
  /** 0 to 100 while it arrives; 100 once there. */
  progress: number;
  /** Where it goes, how much it weighs. */
  detail?: string;
  /** Why it failed. */
  error?: string;
}

/**
 * A pill above the bar while files are imported, then how it ended. Pressed, it lists them, each
 * failure with its reason.
 */
export function ImportTracker({
  files,
  defaultOpen = false,
  footer,
  className,
}: {
  files: ImportedFile[];
  defaultOpen?: boolean;
  /** Under the list: what to do about it. */
  footer?: React.ReactNode;
  className?: string;
}) {
  const t = useSharedMessages().ui.importTracker;
  const [open, setOpen] = React.useState(defaultOpen);
  const failed = files.filter((file) => file.error !== undefined).length;
  const done = files.filter((file) => file.error === undefined && file.progress >= 100).length;
  const running = done + failed < files.length;
  const value = files.reduce((sum, file) => sum + file.progress, 0) / Math.max(1, files.length);
  return (
    <div className={cn('grid justify-items-center gap-3', className)}>
      {open && (
        <ul className="grid w-[min(520px,100%)] gap-1 rounded-box bg-white p-2 shadow-float">
          {files.map((file) => (
            <li key={file.id} className="flex min-h-14 items-center gap-3 rounded-inner p-2">
              <KindIcon kind={file.kind} size={44} />
              <span className="min-w-0 flex-1">
                <b className="block truncate font-medium">{file.name}</b>
                {file.error ? (
                  <small className="block text-coral-ink text-small">{file.error}</small>
                ) : (
                  file.detail && (
                    <small className="block truncate text-grey text-small">{file.detail}</small>
                  )
                )}
              </span>
              <span className="pr-3">
                {file.error ? (
                  <WarningIcon aria-label={t.failedOne} weight="bold" className="size-5" />
                ) : file.progress >= 100 ? (
                  <CheckIcon aria-label={t.doneOne} weight="bold" className="size-5" />
                ) : (
                  <Ring value={file.progress} size={28} label={`${Math.round(file.progress)} %`} />
                )}
              </span>
            </li>
          ))}
          {footer && (
            <li className="flex flex-wrap items-center justify-end gap-2 p-2">{footer}</li>
          )}
        </ul>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex h-11 items-center gap-3 rounded-control bg-white pr-5 pl-2 text-small shadow-float"
      >
        {running ? (
          <Ring value={value} size={28} />
        ) : (
          <span
            data-free-corners
            aria-hidden
            className={cn(
              'grid size-7 place-items-center rounded-full',
              failed > 0 ? 'bg-coral-soft text-coral-ink' : 'bg-mint-soft text-mint-ink',
            )}
          >
            {failed > 0 ? (
              <WarningIcon weight="bold" className="size-3.5" />
            ) : (
              <CheckIcon weight="bold" className="size-3.5" />
            )}
          </span>
        )}
        <span role="status">
          {running ? t.running(done, files.length) : failed > 0 ? t.failed(failed) : t.done(done)}
        </span>
      </button>
    </div>
  );
}
