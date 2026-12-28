import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { describedBy, fieldBox, Labelled, type LabelledProps } from './labelled.tsx';

export interface TextAreaProps
  extends LabelledProps,
    Omit<React.ComponentProps<'textarea'>, 'className' | 'children'> {}

/** Grows with its text, 116 at first; no scrollbar before ten lines. */
export function TextArea({ label, help, error, className, id, ...props }: TextAreaProps) {
  const own = React.useId();
  const areaId = id ?? own;
  const area = React.useRef<HTMLTextAreaElement>(null);
  const fit = React.useCallback(() => {
    const element = area.current;
    if (!element) return;
    element.style.height = 'auto';
    // The border, which the scroll height leaves out.
    element.style.height = `${element.scrollHeight + 3}px`;
  }, []);
  // A value given from outside changes the height too.
  React.useLayoutEffect(fit);
  return (
    <Labelled id={areaId} label={label} help={help} error={error} className={className}>
      <textarea
        {...props}
        ref={area}
        id={areaId}
        onInput={(event) => {
          fit();
          props.onInput?.(event);
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(areaId, { help, error })}
        className={cn(
          fieldBox,
          'max-h-[263px] min-h-29 w-full resize-none rounded-control px-[18px] py-2.5 outline-none focus:border-ink focus:shadow-halo placeholder:text-grey',
        )}
      />
    </Labelled>
  );
}
