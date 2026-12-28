import type { Tint } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { cn } from '../lib/cn.ts';
import { AvatarStack, type AvatarStackProps } from '../show/avatar-stack.tsx';

const ORDER: Tint[] = ['mint', 'blue', 'coral', 'lilac', 'peach', 'butter'];

/** The tint of the person at `index`: the six, in turn, in the order of the faces. */
export function cursorTint(index: number): Tint {
  return ORDER[index % ORDER.length] as Tint;
}

/** Those who are in the page, on top, in the order their tints were given. */
export function NamedCursors({ people, className }: Omit<AvatarStackProps, 'max' | 'size'>) {
  return <AvatarStack people={people} max={6} {...(className !== undefined && { className })} />;
}

export interface CaretProps {
  name: string;
  tint: Tint;
  /** Their name shows while they write, then fades. */
  writing?: boolean;
  /** Near the right edge, the name goes to the left of the line. */
  flip?: boolean;
  /** In the editor's box; in the line of text without. */
  at?: { top: number; left: number; height: number };
}

/** Someone else's cursor: a 2 px line and their name. */
function Caret({ name, tint, writing = false, flip = false, at }: CaretProps) {
  const t = useSharedMessages().ui.editor;
  return (
    <span
      data-tint={tint}
      data-free-corners
      style={at}
      className={cn(
        'w-0.5 bg-tint-ink',
        at ? 'absolute z-local-1' : 'relative inline-block h-[1.2em] align-text-bottom',
      )}
    >
      <span
        role="img"
        aria-label={t.writing(name)}
        data-tiny
        data-free-corners
        className={cn(
          'absolute bottom-full whitespace-nowrap rounded-full bg-tint-ink px-2 font-medium text-tiny text-white transition-opacity duration-move',
          flip ? 'right-0 rounded-br-none' : 'left-0 rounded-bl-none',
          !writing && 'opacity-0',
        )}
      >
        {name}
      </span>
    </span>
  );
}

NamedCursors.Caret = Caret;
