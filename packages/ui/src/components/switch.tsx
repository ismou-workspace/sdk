import { Switch as SwitchPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Label } from './label.tsx';

/** An on/off setting that applies at once (a checkbox is for a choice a form submits). */
export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'peer inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent shadow-xs outline-none transition-colors focus-visible:border-ring focus-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-4 rounded-full bg-card shadow-sm ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0"
      />
    </SwitchPrimitive.Root>
  );
}

export interface SwitchFieldProps
  extends Omit<React.ComponentProps<typeof Switch>, 'id' | 'children'> {
  id: string;
  label: React.ReactNode;
  /** What turning it on means, under the label. */
  description?: React.ReactNode;
  /** Shown before the label: a service's logo. */
  media?: React.ReactNode;
}

/** A setting turned on or off, at once: its label and what it means, the switch at the end. */
export function SwitchField({ id, label, description, media, ...props }: SwitchFieldProps) {
  const descriptionId = `${id}-description`;
  return (
    <div data-slot="switch-field" className="flex items-center gap-3">
      {media}
      <div className="grid min-w-0 flex-1 gap-1">
        <Label htmlFor={id}>{label}</Label>
        {description && (
          <p id={descriptionId} className="text-muted-foreground text-sm">
            {description}
          </p>
        )}
      </div>
      <Switch id={id} aria-describedby={description ? descriptionId : undefined} {...props} />
    </div>
  );
}
