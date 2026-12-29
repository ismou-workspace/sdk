import { CheckIcon, MinusIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface CheckProps
  extends Omit<React.ComponentProps<'input'>, 'type' | 'children' | 'className'> {
  /** The words beside the circle: the whole line answers. */
  children: React.ReactNode;
  /** Some of what it stands for are ticked: a dash, until it is pressed. */
  mixed?: boolean;
  className?: string;
}

const line =
  'flex min-h-11 cursor-pointer items-center gap-3 phone:min-h-14 has-disabled:cursor-default has-disabled:opacity-[0.38]';
const circle =
  'field-border peer size-6 cursor-pointer appearance-none rounded-full border-edge bg-white transition-[background-color,border-color] duration-quick checked:border-ink checked:bg-ink disabled:cursor-default';
const mark =
  'pointer-events-none col-start-1 row-start-1 scale-0 text-white transition-[scale] duration-quick peer-checked:scale-100';

export type TickProps = Omit<React.ComponentProps<'input'>, 'children'> & {
  /** A radio is the dot: one only, of those that share a `name`. */
  type?: 'checkbox' | 'radio';
  /** Some of what it stands for are ticked: a dash, until it is pressed. */
  mixed?: boolean;
};

/** The circle alone, 24 across, ticked or not: for a line whose words are something else than its label. */
export function Tick({ type = 'checkbox', mixed = false, className, ...props }: TickProps) {
  const input = React.useRef<HTMLInputElement>(null);
  React.useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
  });
  return (
    <span className="grid shrink-0 place-items-center">
      <input
        {...props}
        ref={input}
        type={type}
        data-boundary
        data-free-corners
        className={cn(
          circle,
          'col-start-1 row-start-1 indeterminate:border-ink indeterminate:bg-ink',
          className,
        )}
      />
      {mixed ? (
        <MinusIcon aria-hidden weight="bold" className={cn(mark, 'size-4 scale-100')} />
      ) : type === 'checkbox' ? (
        <CheckIcon aria-hidden weight="bold" className={cn(mark, 'size-4')} />
      ) : (
        <span
          aria-hidden
          data-free-corners
          className={cn(mark, 'size-2.5 rounded-full bg-white')}
        />
      )}
    </span>
  );
}

function Choosable({
  type,
  children,
  className,
  ...props
}: CheckProps & { type: 'checkbox' | 'radio' }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: `Tick` holds the input.
    <label className={cn(line, className)}>
      <Tick type={type} {...props} />
      <span className="min-w-0">{children}</span>
    </label>
  );
}

/** A tick: one of several that can be taken. Always a circle. */
export function Check(props: CheckProps) {
  return <Choosable type="checkbox" {...props} />;
}

/** A dot: one only. Those that go together share a `name`. */
export function Radio(props: CheckProps) {
  return <Choosable type="radio" {...props} />;
}
