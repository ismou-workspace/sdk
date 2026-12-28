import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CheckIcon, TrashIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { Spinner } from '../feedback/spinner.tsx';
import { cn } from '../lib/cn.ts';
import type { Choice } from '../lib/types.ts';
import { fieldBox } from './labelled.tsx';
import { Select } from './select.tsx';

export interface LineDraft<K extends string> {
  value: string;
  kind: K | undefined;
  /** What the person wrote for a kind of their own. */
  words: string;
}

export interface EditLineProps<K extends string> {
  /** What the value is. */
  label: string;
  value: string;
  /** What the value is, picked in a pill before it. */
  kinds?: Choice<K>[];
  kind?: K;
  /** The kind whose words the person writes, and those it has. */
  own?: { kind: K; words: string; max?: number };
  type?: 'text' | 'tel' | 'email' | 'url';
  /** Several lines: `Ctrl Enter` keeps. */
  lines?: boolean;
  /**
   * Keeps what was written, or what was emptied. Thrown, the message stays under the text, with
   * "Try again" when the error says `retry`.
   */
  onKeep: (draft: LineDraft<K>) => unknown | Promise<unknown>;
  /** The line closes: kept, left as it was. */
  onClose: () => void;
  /** Takes the line away; a new one has none. */
  onRemove?: () => unknown | Promise<unknown>;
  className?: string;
}

/**
 * A line corrected where it is read: its kind in a pill, its field, a tick and a bin. Enter or
 * leaving keeps, Escape leaves it as it was. What is typed is the line's own: a change arriving
 * meanwhile doesn't replace it.
 */
export function EditLine<K extends string>({
  label,
  value,
  kinds,
  kind,
  own,
  type = 'text',
  lines = false,
  onKeep,
  onClose,
  onRemove,
  className,
}: EditLineProps<K>) {
  const t = useSharedMessages().ui.editLine;
  const common = useSharedMessages().common;
  const [first] = React.useState<LineDraft<K>>(() => ({ value, kind, words: own?.words ?? '' }));
  const [draft, setDraft] = React.useState(first);
  const [failure, setFailure] = React.useState<{ message: string; retry: boolean }>();
  const [saving, setSaving] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const busy = React.useRef(false);
  const errorId = React.useId();
  const owned = own !== undefined && draft.kind === own.kind;

  const run = async (work: () => unknown | Promise<unknown>) => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setFailure(undefined);
    try {
      await work();
      onClose();
    } catch (error) {
      setFailure({
        message: error instanceof Error ? error.message : String(error),
        retry: (error as { retry?: boolean }).retry === true,
      });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const keep = () => {
    const same =
      draft.value === first.value && draft.kind === first.kind && draft.words === first.words;
    // A new line left empty was never there.
    if (same || (draft.value.trim() === '' && !onRemove)) return onClose();
    void run(() => onKeep({ ...draft, value: draft.value.trim(), words: draft.words.trim() }));
  };
  const latest = React.useRef(keep);
  latest.current = keep;

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    } else if (event.key === 'Enter' && (!lines || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      keep();
    }
  };

  const text = {
    'aria-label': label,
    'aria-invalid': failure ? true : undefined,
    'aria-describedby': failure ? errorId : undefined,
    value: draft.value,
    disabled: saving,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft({ ...draft, value: event.target.value }),
    onKeyDown,
  };

  const pill =
    owned && own ? (
      <input
        aria-label={t.customKind}
        placeholder={t.customKind}
        maxLength={own.max}
        value={draft.words}
        disabled={saving}
        onChange={(event) => setDraft({ ...draft, words: event.target.value })}
        onKeyDown={onKeyDown}
        className="h-8 w-32 shrink-0 rounded-small bg-mist px-3 text-small outline-none"
      />
    ) : (
      kinds &&
      draft.kind !== undefined && (
        <Select
          shape="small"
          label={label}
          value={draft.kind}
          options={kinds}
          disabled={saving}
          onChange={(next) => setDraft({ ...draft, kind: next })}
        />
      )
    );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears the person leave.
    <div
      ref={root}
      className={cn('flex min-w-0 flex-1 items-start gap-1 py-2', className)}
      aria-busy={saving || undefined}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        // A menu of the line's own takes the focus out: wait to see where it went.
        setTimeout(() => {
          const away =
            !root.current?.contains(document.activeElement) &&
            !document.querySelector('[role="menu"], dialog[open]');
          if (away && root.current) latest.current();
        });
      }}
    >
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
        {lines ? (
          <textarea
            {...text}
            // biome-ignore lint/a11y/noAutofocus: the value just pressed becomes its field.
            autoFocus
            rows={3}
            className={cn(
              fieldBox,
              'min-h-29 w-full resize-y rounded-control px-[18px] py-2.5 outline-none focus:border-ink focus:shadow-halo',
            )}
          />
        ) : (
          <div className={cn(fieldBox, 'flex h-11 items-center gap-2 rounded-control px-[6px]')}>
            {pill}
            <input
              {...text}
              // biome-ignore lint/a11y/noAutofocus: the value just pressed becomes its field.
              autoFocus
              type={type}
              enterKeyHint="done"
              className="-my-[1.5px] h-11 min-w-0 flex-1 bg-transparent px-2 outline-none"
            />
          </div>
        )}
        {failure ? (
          <small id={errorId} role="alert" className="text-coral-ink text-small">
            {failure.message}
            {failure.retry && (
              <button type="button" onClick={keep} className="hit ml-2 font-medium underline">
                {common.retry}
              </button>
            )}
          </small>
        ) : saving ? (
          <small role="status" className="text-grey text-small">
            {t.saving}
          </small>
        ) : (
          <small className="text-grey text-small phone:hidden">
            {lines ? t.hintLines : t.hint}
          </small>
        )}
      </div>
      {saving ? (
        <span className="grid size-11 place-items-center">
          <Spinner />
        </span>
      ) : (
        <>
          <IconButton icon={CheckIcon} weight="bold" label={t.save} onClick={keep} />
          {onRemove && (
            <IconButton icon={TrashIcon} label={t.remove} onClick={() => void run(onRemove)} />
          )}
        </>
      )}
    </div>
  );
}
