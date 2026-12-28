import { useSharedMessages } from '@ismou-workspace/translations/react';
import type { Icon } from '@phosphor-icons/react';
import { Notice } from '../feedback/notice.tsx';
import { cn } from '../lib/cn.ts';

export interface AppWarning {
  id: string;
  icon?: Icon;
  title: string;
  /** One sentence saying the risk, not the rule. */
  text: string;
}

/** Before adding an app: one card per reason, and when there is none, it is said too. */
export function AppWarnings({
  warnings,
  className,
}: {
  warnings: readonly AppWarning[];
  className?: string;
}) {
  const t = useSharedMessages().ui.appWarnings;
  return (
    <div className={cn('grid gap-4', className)}>
      {warnings.length === 0 ? (
        <Notice tone="success">{t.none}</Notice>
      ) : (
        warnings.map((warning) => (
          <Notice
            key={warning.id}
            tone="warning"
            title={warning.title}
            {...(warning.icon && { icon: warning.icon })}
          >
            {warning.text}
          </Notice>
        ))
      )}
    </div>
  );
}
