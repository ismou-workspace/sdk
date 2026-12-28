import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { Notice } from '../feedback/notice.tsx';
import { Skeleton } from '../feedback/skeleton.tsx';
import { cn } from '../lib/cn.ts';
import { List, Row } from '../show/list.tsx';

export interface Version {
  id: string;
  when: string;
  /** Who, and how much. */
  detail: string;
}

export interface VersionsProps {
  /** The latest first. */
  versions: readonly Version[];
  selected: string;
  onSelect: (id: string) => void;
  status?: 'loading' | 'failed' | undefined;
  onRetry?: () => void;
  /** What the page said then. */
  children?: React.ReactNode;
  className?: string;
}

const columns =
  'grid grid-cols-[240px_minmax(0,1fr)] items-start gap-7 phone:grid-cols-1 phone:gap-4';

/**
 * Earlier versions: when and by whom at the left, what the page said at the right; above it on a
 * phone. Restoring makes a new version, so nothing asks.
 */
export function Versions({
  versions,
  selected,
  onSelect,
  status,
  onRetry,
  children,
  className,
}: VersionsProps) {
  const t = useSharedMessages().ui.editor;
  const shared = useSharedMessages().common;
  if (status === 'loading') {
    return (
      <div
        aria-busy="true"
        aria-label={shared.loading}
        role="status"
        className={cn(columns, className)}
      >
        <div className="grid gap-1">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-14 rounded-inner" />
          ))}
        </div>
        <Skeleton className="h-65 rounded-inner phone:h-40" />
      </div>
    );
  }
  if (status === 'failed') {
    return (
      <Notice
        tone="danger"
        title={t.versionsFailed}
        {...(onRetry && { action: { label: shared.retry, onAct: onRetry } })}
        {...(className !== undefined && { className })}
      >
        {t.nothingLost}
      </Notice>
    );
  }
  if (versions.length === 0) return <p className={cn('text-grey', className)}>{t.noVersion}</p>;
  return (
    <div className={cn(columns, className)}>
      <List aria-label={t.versions}>
        {versions.map((version) => (
          <Row
            key={version.id}
            title={version.when}
            detail={version.detail}
            current={version.id === selected}
            onOpen={() => onSelect(version.id)}
          />
        ))}
      </List>
      <section
        aria-live="polite"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling area, reached to scroll it.
        tabIndex={0}
        className="prose max-h-75 min-h-65 overflow-y-auto text-reading phone:max-h-none phone:min-h-0"
      >
        {children}
      </section>
    </div>
  );
}
