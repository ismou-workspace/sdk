import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { Button } from '../act/button.tsx';
import { Dialog } from '../feedback/dialog.tsx';
import { cn } from '../lib/cn.ts';

/** How long a thing stays in the trash, the same in every app. */
export const TRASH_DAYS = 30;

/** The head of a trash: how long things are kept, and the one button that empties, which asks. */
export function TrashHead({
  onEmpty,
  busy = false,
  className,
}: {
  onEmpty: () => void;
  busy?: boolean;
  className?: string;
}) {
  const t = useSharedMessages();
  const [asking, setAsking] = React.useState(false);
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 phone:flex-col phone:items-start',
        className,
      )}
    >
      <p>{t.ui.trashHead.kept(TRASH_DAYS)}</p>
      <Button variant="danger" busy={busy} onClick={() => setAsking(true)}>
        {t.ui.trashHead.empty}
      </Button>
      <Dialog
        open={asking}
        onClose={() => setAsking(false)}
        title={t.ui.trashHead.question}
        actions={
          <>
            <Button onClick={() => setAsking(false)}>{t.common.cancel}</Button>
            <Button
              variant="danger"
              onClick={() => {
                setAsking(false);
                onEmpty();
              }}
            >
              {t.ui.trashHead.empty}
            </Button>
          </>
        }
      >
        <p>{t.ui.trashHead.consequence}</p>
      </Dialog>
    </div>
  );
}
