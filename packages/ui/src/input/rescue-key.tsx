import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';
import { Check } from './check.tsx';

/** The key in groups of four signs. */
export function keyGroups(value: string): string[] {
  return value.replace(/[\s-]/g, '').match(/.{1,4}/g) ?? [];
}

/** A key one writes on paper, shown once: going on waits for "I saved it". */
export function RescueKey({
  value,
  onContinue,
  words,
  children,
  className,
}: {
  value: string;
  onContinue: () => void;
  /** An app's own names for the key, the tick and the button. */
  words?: { label: string; saved: string; next: string };
  /** What else can be done with the key: copy, download, print. */
  children?: React.ReactNode;
  className?: string;
}) {
  const shared = useSharedMessages().ui.rescueKey;
  const t = words ?? shared;
  const [saved, setSaved] = React.useState(false);
  return (
    <div className={cn('grid gap-3', className)}>
      {/* biome-ignore lint/a11y/useSemanticElements: the key read as one, not a form's fields. */}
      <div
        role="group"
        aria-label={t.label}
        className="grid w-full select-all grid-cols-4 gap-x-1 gap-y-2 rounded-box bg-white p-5 text-center shadow-rest"
      >
        {keyGroups(value).map((group, index) => (
          <b key={index} className="font-medium font-mono text-reading tracking-code">
            {group}
          </b>
        ))}
      </div>
      {children}
      <Check checked={saved} onChange={(event) => setSaved(event.target.checked)}>
        {t.saved}
      </Check>
      <Button variant="ink" size="large" wide disabled={!saved} onClick={onContinue}>
        {t.next}
      </Button>
    </div>
  );
}
