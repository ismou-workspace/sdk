import { useSharedMessages } from '@ismou-workspace/translations/react';
import { cn } from '../lib/cn.ts';
import { Ring } from './ring.tsx';

export interface UploadProps {
  /** The name of the one file, or how many there are. */
  files: string | number;
  /** 0 to 100, of all of them. */
  value: number;
  className?: string;
}

/** What is arriving, above the bar where the message will be. */
export function Upload({ files, value, className }: UploadProps) {
  const t = useSharedMessages().ui.upload;
  return (
    <div
      role="status"
      className={cn(
        'inline-flex min-w-0 max-w-full items-center gap-3 rounded-control bg-white py-2 pr-5 pl-2 shadow-float',
        className,
      )}
    >
      <Ring value={value} />
      <span className="truncate">{typeof files === 'number' ? t.files(files) : files}</span>
    </div>
  );
}
