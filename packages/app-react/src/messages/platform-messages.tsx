import { useSharedMessages } from '@ismou-workspace/translations/react';
import { List, Notice, Row, Toasts } from '@ismou-workspace/ui';
import { useEffect } from 'react';
import { useMessagesContext } from './messages-context.ts';

/** The messages themselves: the connection, a notification, the toast. */
export function MessageStack() {
  const t = useSharedMessages().platform.offline;
  const { connection, offlineText, notice, toast, dismissToast } = useMessagesContext();
  return (
    <>
      {connection && (
        <Notice
          tone={connection === 'away' ? 'warning' : 'success'}
          title={connection === 'away' ? t.away : t.back}
          small
        >
          {connection === 'away' && offlineText}
        </Notice>
      )}
      <div role="status">
        {notice && (
          <List className="rounded-box bg-white p-2 shadow-float">
            <Row
              media={{ app: notice.iconUrl }}
              title={notice.title}
              detail={notice.body}
              href={notice.url}
            />
          </List>
        )}
      </div>
      <Toasts
        toast={toast}
        onDismiss={() => {
          if (toast) dismissToast(toast.id);
        }}
      />
    </>
  );
}

export interface PlatformMessagesProps {
  /** The app's router: `G` then its letter, and a bar's result, go there without reloading. */
  navigate?: (path: string) => void;
}

/**
 * The platform's messages above a bar: put it in the `above` of a `BarZone` drawn by hand (the
 * core's bar). `AppBar` has it.
 */
export function PlatformMessages({ navigate }: PlatformMessagesProps) {
  const { claim } = useMessagesContext();
  useEffect(() => claim(navigate), [claim, navigate]);
  return <MessageStack />;
}
