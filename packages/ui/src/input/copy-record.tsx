import type { StatusTone } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { Notice } from '../feedback/notice.tsx';
import { cn } from '../lib/cn.ts';
import { Badge } from '../show/badge.tsx';
import { Surface } from '../show/surface.tsx';
import { CopyButton } from './copy-button.tsx';

export type RecordState = 'inPlace' | 'improve' | 'wrong' | 'missing';

const TONES: Record<RecordState, StatusTone> = {
  inPlace: 'success',
  improve: 'warning',
  wrong: 'danger',
  missing: 'danger',
};

export interface CopiedRecord {
  id: string;
  /** Its purpose, in plain words. */
  title: string;
  state: RecordState;
  /** The state in the app's own words: "Not seen yet". */
  stateLabel?: string;
  parts: { label: string; value: string }[];
  /** What is there instead, and what it causes. */
  found?: { value: string; effect?: string };
}

/** Values to carry to someone else, each with its own copy button. */
export function CopyRecord({ record, className }: { record: CopiedRecord; className?: string }) {
  const t = useSharedMessages().ui.copyRecord;
  const { title, state, stateLabel, parts, found } = record;
  return (
    <div className={cn('px-5 pt-2 pb-3', className)}>
      <div className="flex min-h-11 items-center gap-3">
        <b className="min-w-0 flex-1 font-medium">{title}</b>
        <Badge tone={TONES[state]}>{stateLabel ?? t.states[state]}</Badge>
      </div>
      <dl className="grid grid-cols-[72px_minmax(0,1fr)_44px] items-center gap-x-3">
        {parts.map((part) => (
          <React.Fragment key={part.label}>
            <dt className="text-grey text-small">{part.label}</dt>
            <dd className="wrap-anywhere min-h-11 content-center py-2 font-mono text-code">
              {part.value}
            </dd>
            <dd>
              <CopyButton value={part.value} label={t.copy(part.label, title)} />
            </dd>
          </React.Fragment>
        ))}
      </dl>
      {found && (
        <div className="mt-1 mb-2 text-small">
          <p>
            <b className="font-medium">{t.found}</b>{' '}
            <code className="wrap-anywhere font-mono text-code">{found.value}</code>
          </p>
          {found.effect && <p>{found.effect}</p>}
        </div>
      )}
    </div>
  );
}

export interface CopyRecordsProps {
  records: CopiedRecord[];
  /** Says how many were found, with a button to the host when it is known. */
  summary?: { found: number; effect?: string; host?: { name: string; onOpen: () => void } };
  className?: string;
}

/** The records to add at a host, each apart from the next. */
export function CopyRecords({ records, summary, className }: CopyRecordsProps) {
  const t = useSharedMessages().ui.copyRecord;
  return (
    <div className={cn('grid gap-2', className)}>
      {summary && (
        <Notice
          tone={summary.found < records.length ? 'danger' : 'success'}
          title={t.count(summary.found, records.length)}
          {...(summary.host && {
            action: { label: t.open(summary.host.name), onAct: summary.host.onOpen },
          })}
        >
          {summary.effect}
        </Notice>
      )}
      <Surface padding="rows">
        {records.map((record) => (
          <CopyRecord
            key={record.id}
            record={record}
            className="border-line [&+&]:mt-1 [&+&]:border-t [&+&]:pt-4"
          />
        ))}
      </Surface>
    </div>
  );
}
