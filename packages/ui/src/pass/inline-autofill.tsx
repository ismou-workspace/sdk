import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { AppIcon } from '../show/app-icon.tsx';
import { List, Row } from '../show/list.tsx';
import type { MediaProps } from '../show/media.tsx';
import { Surface } from '../show/surface.tsx';

export interface Suggestion {
  id: string;
  title: string;
  detail?: string;
  media?: MediaProps;
}

export interface InlineAutofillProps {
  /** This site's login first. */
  suggestions: Suggestion[];
  /** One touch fills, and copies the code. */
  onFill: (id: string) => void;
  /** Open from the start: for the catalogue. */
  defaultOpen?: boolean;
  className?: string;
}

/**
 * Pass in another site's field: its small icon, and the list under it once touched. The page keeps
 * its own style, ours starts at the list.
 */
export function InlineAutofill({
  suggestions,
  onFill,
  defaultOpen = false,
  className,
}: InlineAutofillProps) {
  const t = useSharedMessages().ui.inlineAutofill;
  const [open, setOpen] = React.useState(defaultOpen);
  const id = React.useId();
  const fill = (chosen: string) => {
    setOpen(false);
    onFill(chosen);
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape, from anything in it.
    <div
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
      className={cn('grid justify-items-end gap-1', className)}
    >
      <button
        type="button"
        aria-label={t.open}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="hit grid size-8 place-items-center rounded-full"
      >
        <AppIcon app="pass" size={28} />
      </button>
      {open && (
        <Surface
          id={id}
          padding="rows"
          className="w-full phone:bg-transparent phone:p-0 phone:shadow-none"
        >
          {/* On a phone, pills above the keyboard; else the same line as everywhere. */}
          <List className="phone:flex phone:overflow-x-auto phone:p-3 phone:scrollbar-none">
            {suggestions.map((suggestion) => (
              <Row
                key={suggestion.id}
                title={suggestion.title}
                detail={suggestion.detail}
                {...(suggestion.media && { media: suggestion.media })}
                onOpen={() => fill(suggestion.id)}
                className="phone:w-max phone:shrink-0 phone:rounded-full phone:bg-white phone:pr-4 phone:shadow-float"
              />
            ))}
          </List>
        </Surface>
      )}
    </div>
  );
}
