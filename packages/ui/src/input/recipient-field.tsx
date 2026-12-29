import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';
import { describedBy, fieldBox, Labelled, type LabelledProps } from './labelled.tsx';

export interface Recipient {
  id: string;
  /** What it is written as: a name, an address. */
  label: string;
}

export interface RecipientFieldProps extends LabelledProps {
  id?: string;
  /** The people so far: chips, in the field, before what is being written. */
  recipients: readonly Recipient[];
  onRemove: (id: string) => void;
  value: string;
  onValueChange: (value: string) => void;
  /** Enter or a comma: what is written becomes a recipient. */
  onCommit?: (value: string) => void;
  /** What to write: "Name or email address". */
  placeholder?: string;
  /** At the field's end, after the text: a button, such as a list. */
  end?: React.ReactNode;
}

/**
 * Who a message goes to: a chip per person inside the field, the text beside them. Its error is
 * under the field, where the trouble is.
 */
export function RecipientField({
  label,
  help,
  error,
  hideLabel,
  className,
  id,
  recipients,
  onRemove,
  value,
  onValueChange,
  onCommit,
  placeholder,
  end,
}: RecipientFieldProps) {
  const messages = useSharedMessages();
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
      <div
        className={cn(
          fieldBox,
          'flex min-h-11 flex-wrap items-center gap-1.5 rounded-control px-[18px] py-1.5',
        )}
      >
        {recipients.map((recipient) => (
          <span
            key={recipient.id}
            className="inline-flex h-8 max-w-full min-w-0 items-center gap-1 rounded-small bg-mist pr-1 pl-3 text-small"
          >
            <span className="truncate">{recipient.label}</span>
            <IconButton
              icon={XIcon}
              weight="bold"
              size="small"
              label={messages.ui.attachment.remove(recipient.label)}
              onClick={() => onRemove(recipient.id)}
            />
          </span>
        ))}
        <input
          id={inputId}
          value={value}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(inputId, { help, error })}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={(event) => {
            if ((event.key === 'Enter' || event.key === ',') && value.trim() !== '' && onCommit) {
              event.preventDefault();
              onCommit(value.trim());
            }
          }}
          className="-my-[1.5px] h-8 min-w-24 flex-1 bg-transparent outline-none placeholder:text-grey"
        />
        {end}
      </div>
    </Labelled>
  );
}
