import { useSharedMessages } from '@ismou-workspace/translations/react';
import { Button } from '../act/button.tsx';
import { linkStyles } from '../act/link.tsx';
import { cn } from '../lib/cn.ts';
import { Media, type MediaProps } from '../show/media.tsx';

/** Without an answer for this long, nothing changes. */
export const CONFIRMATION_WAIT_MS = 10 * 60 * 1000;

/**
 * How it ended. `failed`: allowed, and it did not leave. `edited`: the person took the draft over.
 * `superseded`: they wrote something else.
 */
export type ConfirmationEnd =
  | 'done'
  | 'all'
  | 'always'
  | 'refused'
  | 'unanswered'
  | 'failed'
  | 'edited'
  | 'superseded';

export interface Change {
  label: string;
  /** Struck through; nothing when it is added. */
  before?: string;
  after: string;
}

export interface ConfirmationProps {
  /** What it acts on: its icon and "Event, in Calendar". */
  about: { media: MediaProps; label: string };
  title: string;
  /** A line per thing that changes; the others are not quoted. */
  changes: readonly Change[];
  /** The button's verb. */
  verb: string;
  /** It deletes: pale red rather than ink. */
  danger?: boolean;
  onAllow: () => void;
  onRefuse: () => void;
  /** Take the draft over to finish it oneself. */
  onEdit?: (() => void) | undefined;
  /** Allow everything, for the time of this answer. */
  onAllowAll?: (() => void) | undefined;
  /** Always allow this gesture; never for sending, sharing or deleting. */
  always?: { gesture: string; onAllow: () => void } | undefined;
  busy?: boolean;
  /** Once over, the card folds to its title and how it ended. */
  end?: ConfirmationEnd | undefined;
  className?: string;
}

/** Before struck through, after beside it, and the verb on the button. */
export function Confirmation({
  about,
  title,
  changes,
  verb,
  danger = false,
  onAllow,
  onRefuse,
  onEdit,
  onAllowAll,
  always,
  busy = false,
  end,
  className,
}: ConfirmationProps) {
  const messages = useSharedMessages();
  const t = messages.ui.confirmation;
  const quiet = cn(linkStyles, 'relative min-h-11 justify-self-start text-left text-small');
  return (
    <div
      data-surface
      data-screen
      className={cn('grid w-full max-w-85 rounded-box bg-white p-7 shadow-rest', className)}
    >
      <p className="flex items-center gap-2 text-grey text-small">
        <Media {...about.media} size={24} />
        {about.label}
      </p>
      <b className="mt-4 block font-medium text-reading wrap-anywhere">{title}</b>
      {!end && changes.length > 0 && (
        <dl className="mt-4 grid gap-3">
          {changes.map((change) => (
            <div key={change.label}>
              <dt className="text-grey text-small">{change.label}</dt>
              <dd className="flex flex-wrap items-center gap-x-2 gap-y-1 wrap-anywhere">
                {change.before && (
                  <>
                    <del className="text-grey">{change.before}</del>
                    <span aria-hidden className="text-grey">
                      →
                    </span>
                  </>
                )}
                <ins className="no-underline">{change.after}</ins>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {end ? (
        <p role="status" className="mt-4 text-grey text-small">
          {t.ends[end]}
        </p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant={danger ? 'danger' : 'ink'} onClick={onAllow} busy={busy}>
              {verb}
            </Button>
            {onEdit && (
              <Button onClick={onEdit} disabled={busy}>
                {messages.common.edit}
              </Button>
            )}
            <Button onClick={onRefuse} disabled={busy}>
              {t.refuse}
            </Button>
          </div>
          {(onAllowAll || always) && (
            <div className="mt-2 grid">
              {onAllowAll && (
                <button type="button" onClick={onAllowAll} disabled={busy} className={quiet}>
                  {t.allowAll}
                </button>
              )}
              {always && (
                <button type="button" onClick={always.onAllow} disabled={busy} className={quiet}>
                  {t.always(always.gesture)}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
