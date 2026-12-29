import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';
import type { Choice } from '../lib/types.ts';
import { inFieldButton } from './field.tsx';
import { describedBy, fieldBox, Labelled, type LabelledProps } from './labelled.tsx';
import { Select } from './select.tsx';

const line = '-my-[1.5px] h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-grey';
const box = cn(fieldBox, 'flex h-11 items-center gap-2 rounded-control px-[18px]');
/** The pill stands at 6 from the field's edge. */
const kindPill = '-ml-[12.5px]';

export interface TypedFieldProps<V extends string>
  extends LabelledProps,
    Omit<React.ComponentProps<'input'>, 'size' | 'className' | 'children'> {
  kinds: Choice<V>[];
  kind: V;
  onKindChange: (kind: V) => void;
  /** At the field's end, after the value: a cross, a button. `inFieldButton` sizes it. */
  end?: React.ReactNode;
}

/**
 * A value and what it is (mobile or home): a small pill inside the field, before the value. Its
 * name may be hidden, with the placeholder saying it.
 */
export function TypedField<V extends string>({
  label,
  help,
  error,
  hideLabel,
  className,
  kinds,
  kind,
  onKindChange,
  end,
  id,
  ...props
}: TypedFieldProps<V>) {
  const t = useSharedMessages().ui.typedField;
  const own = React.useId();
  const inputId = id ?? own;
  return (
    <Labelled
      id={inputId}
      label={label}
      help={help}
      error={error}
      hideLabel={hideLabel}
      className={className}
    >
      <div className={box}>
        <Select
          shape="small"
          label={t.kind}
          value={kind}
          options={kinds}
          onChange={onKindChange}
          className={kindPill}
        />
        <input
          {...props}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(inputId, { help, error })}
          className={line}
        />
        {end}
      </div>
    </Labelled>
  );
}

export interface FieldPairProps<V extends string> {
  name: string;
  onNameChange: (name: string) => void;
  value: string;
  onValueChange: (value: string) => void;
  /** What the value is: text, hidden, link. */
  kinds?: Choice<V>[];
  kind?: V;
  onKindChange?: (kind: V) => void;
  /** The cross takes both away. */
  onRemove: () => void;
  className?: string;
}

/** A field one names oneself: the name over its value, removed by one cross. */
export function FieldPair<V extends string>({
  name,
  onNameChange,
  value,
  onValueChange,
  kinds,
  kind,
  onKindChange,
  onRemove,
  className,
}: FieldPairProps<V>) {
  const t = useSharedMessages().ui.typedField;
  return (
    <div className={cn('grid grid-cols-1 gap-1', className)}>
      <div className={box}>
        <input
          aria-label={t.name}
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          className={line}
        />
        {kinds && kind !== undefined && onKindChange && (
          <Select
            shape="small"
            label={t.kind}
            value={kind}
            options={kinds}
            onChange={onKindChange}
            className="-mr-[12.5px]"
          />
        )}
      </div>
      <div className={box}>
        <input
          aria-label={t.value}
          type={kind === 'hidden' ? 'password' : 'text'}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className={line}
        />
        <IconButton icon={XIcon} label={t.remove} onClick={onRemove} className={inFieldButton} />
      </div>
    </div>
  );
}
