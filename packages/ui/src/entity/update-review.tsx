import { useSharedMessages } from '@ismou-workspace/translations/react';
import { Button } from '../act/button.tsx';
import { Dialog } from '../feedback/dialog.tsx';
import { type Permission, PermissionRow } from './permission-row.tsx';

export interface UpdateChange {
  /** What changes: "Address", "Types". */
  label: string;
  /** What it was, struck through; nothing when it is new. */
  from?: string;
  to: string;
}

export interface UpdateReviewProps {
  open: boolean;
  /** Without answering: the app keeps its rights meanwhile. */
  onClose: () => void;
  appName: string;
  changes: readonly UpdateChange[];
  /** The rights it would gain. */
  added: readonly Permission[];
  onAccept: () => void;
  onDeny: () => void;
  busy?: boolean;
}

/** An update asking for more: what changes, what the app could do, what holds meanwhile, two answers. */
export function UpdateReview({
  open,
  onClose,
  appName,
  changes,
  added,
  onAccept,
  onDeny,
  busy = false,
}: UpdateReviewProps) {
  const t = useSharedMessages().ui.updateReview;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t.title(appName)}
      actions={
        <>
          <Button onClick={onDeny} disabled={busy}>
            {t.decline}
          </Button>
          <Button variant="ink" onClick={onAccept} busy={busy}>
            {t.approve}
          </Button>
        </>
      }
    >
      {changes.length > 0 && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-7 gap-y-2">
          {changes.map((change) => (
            <div key={change.label} className="contents">
              <dt className="text-grey">{change.label}</dt>
              <dd className="wrap-anywhere">
                {change.from && (
                  <>
                    <del className="text-grey">{change.from}</del> <span aria-hidden>→</span>{' '}
                  </>
                )}
                <ins className="no-underline">{change.to}</ins>
              </dd>
            </div>
          ))}
        </dl>
      )}
      <ul>
        {added.map(({ id, ...permission }) => (
          <PermissionRow key={id} {...permission} isNew />
        ))}
      </ul>
      <p className="text-grey text-small">{t.meanwhile(appName)}</p>
    </Dialog>
  );
}
