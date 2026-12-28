import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { Button } from '../act/button.tsx';
import { Select } from '../input/select.tsx';
import { cn } from '../lib/cn.ts';
import type { Choice } from '../lib/types.ts';
import { List, Row } from '../show/list.tsx';
import type { MediaProps } from '../show/media.tsx';
import { Surface } from '../show/surface.tsx';

export interface SavePromptProps {
  /** The site. */
  name: string;
  account: string;
  media?: MediaProps;
  vaults: Choice[];
  vault: string;
  onVaultChange: (vault: string) => void;
  onSave: () => void;
  onLater: () => void;
  onNever: () => void;
  className?: string;
}

/** Unanswered, it goes: as if "not now". */
export const PROMPT_STAYS_MS = 20_000;

/** Keeps what was just typed. It blocks nothing and leaves by itself. */
export function SavePrompt({
  name,
  account,
  media,
  vaults,
  vault,
  onVaultChange,
  onSave,
  onLater,
  onNever,
  className,
}: SavePromptProps) {
  const t = useSharedMessages().ui.savePrompt;
  const title = React.useId();
  // Under a pointer or the focus, it stays.
  const [held, setHeld] = React.useState(false);
  const later = React.useRef(onLater);
  later.current = onLater;
  React.useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => later.current(), PROMPT_STAYS_MS);
    return () => clearTimeout(timer);
  }, [held]);
  return (
    <Surface
      role="dialog"
      aria-labelledby={title}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      className={cn('grid w-85 max-w-full grid-cols-1 gap-3 phone:w-full', className)}
    >
      <b id={title} className="text-balance font-medium text-subtitle">
        {t.title}
      </b>
      <List className="-mx-2">
        <Row title={name} detail={account} {...(media && { media })} />
      </List>
      <Select label={t.vault} value={vault} options={vaults} onChange={onVaultChange} />
      <div className="flex flex-wrap gap-2">
        <Button variant="ink" onClick={onSave}>
          {t.save}
        </Button>
        <Button onClick={onLater}>{t.later}</Button>
        <Button variant="bare" onClick={onNever}>
          {t.never}
        </Button>
      </div>
    </Surface>
  );
}
