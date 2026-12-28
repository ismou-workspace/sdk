import { useSharedMessages } from '@ismou-workspace/translations/react';
import { DotsSixVerticalIcon, PlusIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { Button } from '../act/button.tsx';
import { IconButton } from '../act/icon-button.tsx';
import { Tick } from '../input/check.tsx';
import { cn } from '../lib/cn.ts';

export interface NotePageProps extends React.ComponentProps<'article'> {
  /** The URL of a picture, edge to edge at the top. */
  image?: string | undefined;
}

/** A note's white page, under its title in the head. */
export function NotePage({ image, className, children, ...props }: NotePageProps) {
  return (
    <article
      data-surface
      className={cn(
        'mx-auto min-h-105 w-full max-w-190 rounded-box bg-white p-7 text-reading shadow-rest phone:p-5',
        className,
      )}
      {...props}
    >
      {image && (
        <img
          src={image}
          alt=""
          className="-mx-5 -mt-5 mb-7 max-h-90 w-[calc(100%+40px)] max-w-none rounded-inner object-cover phone:-mx-3 phone:-mt-3 phone:mb-5 phone:w-[calc(100%+24px)]"
        />
      )}
      {children}
    </article>
  );
}

export interface NoteLineProps {
  checked: boolean;
  onCheckedChange?: ((checked: boolean) => void) | undefined;
  /** Its words, for the names of its circle and handle. */
  label: string;
  /** What the handle at the end takes to be dragged; no handle without. */
  handle?: React.ComponentProps<'button'> | undefined;
  /** The text, or the editor's node view. */
  children: React.ReactNode;
}

/** A line to tick off: a circle, the text written in place, a handle that moves it. */
function Item({ checked, onCheckedChange, label, handle, children }: NoteLineProps) {
  const t = useSharedMessages().ui.editor;
  return (
    <div className="group/line flex min-h-11 items-start gap-3 py-2">
      {/* biome-ignore lint/a11y/noLabelWithoutControl: `Tick` holds the input; 44 under the finger, 24 to the eye. */}
      <label className="-mx-2.5 -mt-2 -mb-2.5 grid size-11 shrink-0 cursor-pointer place-items-center has-disabled:cursor-default">
        <Tick
          checked={checked}
          disabled={!onCheckedChange}
          onChange={(event) => onCheckedChange?.(event.target.checked)}
          aria-label={t.done(label)}
        />
      </label>
      <div className={cn('min-w-0 flex-1 wrap-anywhere', checked && 'text-grey line-through')}>
        {children}
      </div>
      {handle && (
        <IconButton
          {...handle}
          icon={DotsSixVerticalIcon}
          weight="bold"
          size="small"
          label={t.move(label)}
          className={cn(
            '-my-0.5 cursor-grab text-grey desk:opacity-0 desk:focus-visible:opacity-100 desk:group-hover/line:opacity-100',
            handle.className,
          )}
        />
      )}
    </div>
  );
}

/** Under the last line: one more. */
function AddItem({ onAdd }: { onAdd: () => void }) {
  const t = useSharedMessages().ui.editor;
  return (
    <Button variant="bare" icon={PlusIcon} onClick={onAdd} className="mt-2 px-3 text-body">
      {t.addItem}
    </Button>
  );
}

NotePage.Item = Item;
NotePage.AddItem = AddItem;
