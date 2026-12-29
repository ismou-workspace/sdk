import { useSharedMessages } from '@ismou-workspace/translations/react';
import { EyeIcon, EyeSlashIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';
import { describedBy, fieldBox, Labelled, type LabelledProps } from './labelled.tsx';

export interface FieldProps
  extends LabelledProps,
    Omit<React.ComponentProps<'input'>, 'size' | 'className' | 'children'> {
  /** What follows what is written: ".example". */
  suffix?: string;
  /** A button inside the field, at its end. */
  end?: React.ReactNode;
  /** A search inside a list or a dialog: its glass, and a cross once something is written. */
  search?: boolean;
  /** Empties the search. */
  onClear?: () => void;
  /** A password that shows from the start: a new one, just made. */
  defaultShown?: boolean | undefined;
}

/** The buttons inside a field stand at 4 from its edge. */
export const inFieldButton = 'hit -mr-[15px] size-9';

/** A name above, one line to write. A password shows itself by its eye. `hideLabel` keeps the name for readers only. */
export function Field({
  label,
  help,
  error,
  hideLabel,
  className,
  suffix,
  end,
  search = false,
  onClear,
  defaultShown = false,
  type = 'text',
  id,
  ...props
}: FieldProps) {
  const t = useSharedMessages().ui.field;
  const own = React.useId();
  const inputId = id ?? own;
  const [shown, setShown] = React.useState(defaultShown);
  const password = type === 'password';
  return (
    <Labelled
      id={inputId}
      label={label}
      help={help}
      error={error}
      hideLabel={hideLabel}
      className={className}
    >
      <div className={cn(fieldBox, 'flex h-11 items-center gap-2 rounded-control px-[18px]')}>
        {search && <MagnifyingGlassIcon aria-hidden className="size-5 shrink-0" />}
        <input
          {...props}
          id={inputId}
          type={password && shown ? 'text' : search ? 'search' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(inputId, { help, error })}
          className="-my-[1.5px] h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-grey [&::-webkit-search-cancel-button]:hidden"
        />
        {suffix && <span className="text-grey">{suffix}</span>}
        {search && onClear && props.value !== '' && (
          <IconButton
            icon={XIcon}
            weight="bold"
            label={t.clear}
            onClick={onClear}
            className={inFieldButton}
          />
        )}
        {password && (
          <IconButton
            icon={shown ? EyeSlashIcon : EyeIcon}
            label={shown ? t.hide : t.show}
            onClick={() => setShown(!shown)}
            className={inFieldButton}
          />
        )}
        {end}
      </div>
    </Labelled>
  );
}
