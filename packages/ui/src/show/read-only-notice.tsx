import { useSharedMessages } from '@ismou-workspace/translations/react';
import { EyeIcon } from '@phosphor-icons/react';
import { Notice } from '../feedback/notice.tsx';

export interface ReadOnlyNoticeProps {
  /** Where the thing is changed. */
  source: string;
  /** Gives Ismou the right to change it. */
  onGrant: () => void;
  className?: string;
}

/**
 * Said once on the screen, with both ways out. What changes the thing is absent there, not greyed.
 */
export function ReadOnlyNotice({ source, onGrant, className }: ReadOnlyNoticeProps) {
  const t = useSharedMessages().ui.readOnly;
  return (
    <Notice
      tone="info"
      icon={EyeIcon}
      small
      title={t.title}
      action={{ label: t.permissions, onAct: onGrant }}
      {...(className !== undefined && { className })}
    >
      {t.text(source)}
    </Notice>
  );
}
