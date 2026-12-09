import { type ClipboardEvent, type KeyboardEvent, useLayoutEffect, useRef } from 'react';
import { cn } from '../lib/cn.ts';

export interface CodeInputProps {
  /** The code so far: its digits, from the first box on. */
  value: string;
  onChange: (value: string) => void;
  /** Every box is filled: the code is whole, nothing to submit (a PIN unlocks on its own). */
  onComplete?: (value: string) => void;
  /** How many digits the code has. */
  length?: number;
  /** Dots instead of the digits: a PIN. */
  masked?: boolean;
  /** `sm`: smaller boxes, in a menu (a field's suggestions, unlocking them). */
  size?: 'default' | 'sm';
  disabled?: boolean;
  autoFocus?: boolean;
  /** The first box's (`FormField` gives it, with the two below). */
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  /** Without a `FormField`: what the code is. */
  'aria-label'?: string;
  className?: string;
}

const digitsOf = (text: string) => text.replace(/\D/g, '');

/**
 * A code of a fixed number of digits, one box each: a PIN, a one-time code. Typing moves to the
 * next box, Backspace back; a pasted code fills the boxes. The digits fill from the first box,
 * never with a gap; once all are there, `onComplete` takes the code, so the form needs no button.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  masked = false,
  size = 'default',
  disabled = false,
  autoFocus = false,
  id,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-label': label,
  className,
}: CodeInputProps) {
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
    // biome-ignore lint/a11y/useSemanticElements: a group of boxes, not a set of form choices.
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      data-slot="code-input"
      className={cn('flex', size === 'sm' ? 'gap-1.5' : 'gap-2', className)}
    >
      {Array.from({ length }, (_, index) => (
        <input
          key={index}
          ref={(box) => {
            boxes.current[index] = box;
          }}
          id={index === 0 ? id : undefined}
          type={masked ? 'password' : 'text'}
          inputMode="numeric"
          autoComplete={index === 0 && !masked ? 'one-time-code' : 'off'}
          aria-label={index === 0 ? undefined : `${index + 1} / ${length}`}
          aria-invalid={invalid}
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
          data-slot="code-input-box"
          className={cn(
            'min-w-0 rounded-md border border-input bg-card text-center font-medium shadow-xs outline-none transition-[color,box-shadow]',
            size === 'sm' ? 'size-8 text-base' : 'size-10 text-lg',
            'focus-visible:border-ring focus-ring',
            'aria-invalid:border-danger aria-invalid:ring-danger/20',
            'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
          )}
        />
      ))}
    </div>
  );
}
