import { useSharedMessages } from '@ismou-workspace/translations/react';
import { Button } from '../act/button.tsx';
import { Dialog } from '../feedback/dialog.tsx';

export interface ShortcutGroup {
  /** "Everywhere", or an app's name. */
  title: string;
  shortcuts: readonly { keys: string; label: string }[];
}

export interface ShortcutsProps {
  open: boolean;
  onClose: () => void;
  groups: readonly ShortcutGroup[];
}

/** The keyboard's shortcuts, by app: the `?` sheet. A phone doesn't offer it. */
export function Shortcuts({ open, onClose, groups }: ShortcutsProps) {
  const t = useSharedMessages().ui.shortcuts;
  const common = useSharedMessages().common;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t.title}
      className="w-[min(720px,calc(100%-32px))]"
      actions={<Button onClick={onClose}>{common.close}</Button>}
    >
      <div className="columns-2 gap-14 phone:columns-1">
        {groups.map((group) => (
          <section key={group.title} className="break-inside-avoid pb-5">
            <h3 className="pb-2 text-subtitle">{group.title}</h3>
            <dl>
              {group.shortcuts.map((shortcut) => (
                <div
                  key={shortcut.keys}
                  className="flex min-h-9 items-center justify-between gap-4"
                >
                  <dt>{shortcut.label}</dt>
                  <dd>
                    <kbd className="whitespace-nowrap rounded-full bg-mist px-2.5 py-0.5 font-medium font-sans text-small">
                      {shortcut.keys}
                    </kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
