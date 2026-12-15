import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CircleNotchIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export function Spinner({ className, ...props }: React.ComponentProps<typeof CircleNotchIcon>) {
  const t = useSharedMessages();
  return (
    <CircleNotchIcon
      data-slot="spinner"
      role="status"
      aria-label={t.common.loading}
      className={cn('size-4 motion-safe:animate-spin text-muted-foreground', className)}
      {...props}
    />
  );
}
