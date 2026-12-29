import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { Spinner } from '../feedback/spinner.tsx';
import { cn } from '../lib/cn.ts';
import { fieldBox } from './labelled.tsx';

export interface EditInPlaceProps {
  value: string;
  /** Keeps what was written; thrown, its message stays under the text. */
  onKeep: (value: string) => unknown | Promise<unknown>;
  /** What the value is. */
  label: string;
  /** Shown while there is none. */
  empty?: string;
  /** Under the field while it is written in: what it takes. Indented with the text. */
  help?: React.ReactNode;
  className?: string;
}

/** A value that becomes its field where it is: Enter or leaving keeps, Escape leaves it. */
export function EditInPlace({ value, onKeep, label, empty, help, className }: EditInPlaceProps) {
  const t = useSharedMessages().ui.editInPlace;
  const [draft, setDraft] = React.useState<string>();
  const [error, setError] = React.useState<string>();
  const [saving, setSaving] = React.useState(false);
  const button = React.useRef<HTMLButtonElement>(null);
  const back = React.useRef(false);
  const errorId = React.useId();
  const helpId = React.useId();

  React.useEffect(() => {
    if (draft === undefined && back.current) {
      back.current = false;
      button.current?.focus();
    }
  }, [draft]);

  const close = (focus: boolean) => {
    back.current = focus;
    setDraft(undefined);
    setError(undefined);
  };

  const keep = async (focus: boolean) => {
    if (draft === undefined || saving) return;
    if (draft === value) return close(focus);
    setSaving(true);
    try {
      await onKeep(draft);
      close(focus);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setSaving(false);
    }
  };

  if (draft === undefined) {
    return (
      <button
        ref={button}
        type="button"
        aria-label={`${t.edit(label)}: ${value || (empty ?? '')}`}
        onClick={() => setDraft(value)}
        className={cn(
          'wrap-anywhere -mx-2 min-h-11 max-w-full rounded-image px-2 text-left hoverable:bg-veil',
          !value && 'text-grey',
          className,
        )}
      >
        {value || empty}
      </button>
    );
  }
  return (
    <span className={cn('grid min-w-0 gap-1', className)}>
      <span className={cn(fieldBox, 'flex h-11 items-center gap-2 rounded-control px-[18px]')}>
        <input
          // biome-ignore lint/a11y/noAutofocus: the value just pressed becomes its field.
          autoFocus
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : help ? helpId : undefined}
          value={draft}
          enterKeyHint="done"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void keep(true);
            } else if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              close(true);
            }
          }}
          onBlur={() => void keep(false)}
          className="-my-[1.5px] h-11 min-w-0 flex-1 bg-transparent outline-none"
        />
        {saving && <Spinner />}
      </span>
      {help && !error && (
        <small id={helpId} className="block px-[18px] pt-1 text-grey text-small">
          {help}
        </small>
      )}
      {error && (
        <small id={errorId} role="alert" className="block px-[18px] pt-1 text-coral-ink text-small">
          {error}
        </small>
      )}
    </span>
  );
}
