import { useSharedMessages } from '@ismou-workspace/translations/react';
import { type ClipboardEvent, type KeyboardEvent, useId, useLayoutEffect, useRef } from 'react';
import { cn } from '../lib/cn.ts';
import { describedBy, fieldBox, Labelled, type LabelledProps } from './labelled.tsx';

export interface CodeFieldProps extends LabelledProps {
  /** The code so far: its digits, from the first box on. */
  value: string;
  onChange: (value: string) => void;
  /** Every box is filled: the code is whole, nothing to submit. */
  onComplete?: (value: string) => void;
  /** How many digits the code has. */
  length?: number;
  /** Dots instead of the digits: a PIN. */
  masked?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  id?: string;
}

const digitsOf = (text: string) => text.replace(/\D/g, '');

/**
 * A code of a fixed number of digits, one box each. Typing moves on, Backspace back, a pasted code
 * fills the boxes; the last digit submits, so there is no button.
 */
export function CodeField({
  label,
  help,
  error,
  className,
  value,
  onChange,
  onComplete,
  length = 6,
  masked = false,
  disabled = false,
  autoFocus = false,
  id,
}: CodeFieldProps) {
  const t = useSharedMessages().ui.codeField;
  const own = useId();
  const fieldId = id ?? own;
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  // The box to focus once the new value is drawn (before, it would be past the first empty one).
  const pendingFocus = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    const box = boxes.current[pendingFocus.current];
    pendingFocus.current = null;
    box?.focus();
    box?.select();
  });

  function focus(index: number) {
    pendingFocus.current = Math.max(0, Math.min(length - 1, index));
    const box = boxes.current[pendingFocus.current];
    if (box && index <= value.length) {
      box.focus();
      box.select();
    }
  }

  /** Writes `digits` from the box `index` on (never past the first empty one). */
  function write(index: number, digits: string) {
    const from = Math.min(index, value.length);
    const next = (value.slice(0, from) + digits + value.slice(from + digits.length)).slice(
      0,
      length,
    );
    onChange(next);
    focus(from + digits.length);
    if (next.length === length && digits.length > 0) onComplete?.(next);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      // An empty box: the digit before it goes.
      const at = index < value.length ? index : value.length - 1;
      if (at < 0) return;
      onChange(value.slice(0, at) + value.slice(at + 1));
      focus(at);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focus(Math.min(index + 1, value.length));
    }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const digits = digitsOf(event.clipboardData.getData('text'));
    if (digits) write(index, digits);
  }

  return (
    <Labelled id={fieldId} label={label} help={help} error={error} group className={className}>
      <div className="flex gap-2">
        {Array.from({ length }, (_, index) => (
          <input
            key={index}
            ref={(box) => {
              boxes.current[index] = box;
            }}
            type={masked ? 'password' : 'text'}
            inputMode="numeric"
            autoComplete={index === 0 && !masked ? 'one-time-code' : 'off'}
            aria-label={t.digit(index + 1, length)}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(fieldId, { help, error })}
            // biome-ignore lint/a11y/noAutofocus: asked for by the page (a lock screen's only field).
            autoFocus={autoFocus && index === 0}
            disabled={disabled}
            value={value[index] ?? ''}
            onFocus={(event) => {
              // Never a box past the first empty one.
              if (index > value.length) focus(value.length);
              else event.currentTarget.select();
            }}
            onChange={(event) => {
              const digits = digitsOf(event.target.value);
              // The box held a digit: what was typed replaces it.
              const typed = value[index] && digits.length > 1 ? digits.slice(-1) : digits;
              if (typed) write(index, typed);
            }}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            data-boundary
            className={cn(
              fieldBox,
              'h-14 w-11 min-w-0 rounded-control text-center font-medium text-subtitle outline-none focus:border-ink focus:shadow-halo',
            )}
          />
        ))}
      </div>
    </Labelled>
  );
}
