import type { Tint } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import {
  ArrowLeftIcon,
  HighlighterIcon,
  type Icon,
  PlusIcon,
  ProhibitIcon,
} from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';

/** One way of dressing the selected words. */
export interface TextFormat {
  id: string;
  label: string;
  icon: Icon;
  shortcut?: string;
  /** The selection has it: its icon fills. */
  pressed?: boolean;
  onSelect: () => void;
}

/** Where the selection is, in the editor's own box. */
export interface SelectionBox {
  top: number;
  bottom: number;
  left: number;
}

export interface EditorProps {
  /** The app's editor, mounted: its editable text is dressed here. */
  children: React.ReactNode;
  /** While words are selected: the bubble shows above them. */
  selection?: SelectionBox | null | undefined;
  formats?: readonly TextFormat[] | undefined;
  /** The bubble's row of tints: what the selection is highlighted in. */
  highlight?: {
    current?: Tint | undefined;
    onPick: (tint: Tint | undefined) => void;
    /** The format its button follows in the bubble; last without it, or when none has that id. */
    after?: string | undefined;
  };
  /** A phone has no handle in the margin: a plus above the keyboard opens the blocks. */
  onInsert?: (() => void) | undefined;
  /** What floats over the text: `BlockHandle`, `SlashMenu`, `NamedCursors.Caret`. */
  overlay?: React.ReactNode;
  className?: string;
}

/** A white page without toolbar: body 18/28, 65 characters; the shaping shows with a selection. */
export function Editor({
  children,
  selection,
  formats = [],
  highlight,
  onInsert,
  overlay,
  className,
}: EditorProps) {
  const t = useSharedMessages().ui.editor;
  return (
    <div className={cn('relative min-h-60 max-w-[65ch] text-reading', className)}>
      <div className="prose checklist">{children}</div>
      {selection && formats.length > 0 && (
        <Bubble at={selection} formats={formats} highlight={highlight} />
      )}
      {onInsert && (
        <IconButton
          icon={PlusIcon}
          weight="bold"
          label={t.insert}
          variant="white"
          onPointerDown={(event) => event.preventDefault()}
          onClick={onInsert}
          className="shadow-float desk:hidden phone:fixed phone:right-2 phone:bottom-16 phone:z-menu"
        />
      )}
      {overlay}
    </div>
  );
}

const ORDER: Tint[] = ['coral', 'peach', 'butter', 'mint', 'blue', 'lilac'];
/** The bubble's height and its distance to the selection. */
const BUBBLE = 44;
const GAP = 8;

function Bubble({
  at,
  formats,
  highlight,
}: {
  at: SelectionBox;
  formats: readonly TextFormat[];
  highlight: EditorProps['highlight'];
}) {
  const t = useSharedMessages().ui.editor;
  const shared = useSharedMessages();
  const [tints, setTints] = React.useState(false);
  const bubble = React.useRef<HTMLDivElement>(null);
  const [left, setLeft] = React.useState(at.left);

  // Kept inside the editor, whatever its width and the row shown.
  React.useLayoutEffect(() => {
    const box = bubble.current;
    const room = box?.offsetParent?.clientWidth;
    if (!box || !room) return;
    setLeft(Math.max(0, Math.min(at.left, room - box.offsetWidth)));
  });

  // Always above the words, on a desk and a phone alike.
  const place = {
    '--bubble-x': `${left}px`,
    '--bubble-y': `${at.top - BUBBLE - GAP}px`,
  } as React.CSSProperties;

  const format = (item: TextFormat) => (
    <IconButton
      key={item.id}
      icon={item.icon}
      label={item.label}
      shortcut={item.shortcut}
      {...(item.pressed !== undefined && { 'aria-pressed': item.pressed })}
      onClick={item.onSelect}
    />
  );
  const found = formats.findIndex((item) => item.id === highlight?.after);
  const split = found < 0 ? formats.length : found + 1;

  const move = (event: React.KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const buttons = [...(bubble.current?.querySelectorAll('button') ?? [])];
    const next = buttons.indexOf(document.activeElement as HTMLButtonElement) + step;
    buttons[(next + buttons.length) % buttons.length]?.focus();
    event.preventDefault();
  };

  return (
    <div
      ref={bubble}
      role="toolbar"
      aria-label={t.formatting}
      data-surface
      style={place}
      // The words stay selected while a button is pressed.
      onPointerDown={(event) => event.preventDefault()}
      onKeyDown={move}
      className="scrollbar-none absolute top-[var(--bubble-y)] left-[var(--bubble-x)] z-local-9 flex max-w-full overflow-x-auto rounded-control bg-white shadow-float"
    >
      {tints && highlight ? (
        <>
          <IconButton
            icon={ArrowLeftIcon}
            weight="bold"
            label={shared.common.back}
            onClick={() => setTints(false)}
          />
          {ORDER.map((tint) => (
            <button
              key={tint}
              type="button"
              aria-label={t.highlightIn(shared.ui.swatches.names[tint])}
              aria-pressed={highlight.current === tint}
              data-tint={tint}
              onClick={() => {
                highlight.onPick(tint);
                setTints(false);
              }}
              className="grid size-11 shrink-0 place-items-center rounded-full hoverable:bg-veil"
            >
              <span
                aria-hidden
                data-free-corners
                className="size-[22px] rounded-full bg-tint-soft"
              />
            </button>
          ))}
          <IconButton
            icon={ProhibitIcon}
            label={t.noHighlight}
            onClick={() => {
              highlight.onPick(undefined);
              setTints(false);
            }}
          />
        </>
      ) : (
        <>
          {formats.slice(0, split).map(format)}
          {highlight && (
            <IconButton
              icon={HighlighterIcon}
              label={t.highlight}
              aria-pressed={highlight.current !== undefined}
              onClick={() => setTints(true)}
            />
          )}
          {formats.slice(split).map(format)}
        </>
      )}
    </div>
  );
}
