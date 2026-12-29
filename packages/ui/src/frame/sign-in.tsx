import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { Button } from '../act/button.tsx';
import { Artemis } from '../artemis/artemis.tsx';
import { cn } from '../lib/cn.ts';
import { Wordmark } from '../showcase/wordmark.tsx';

export interface SignInProps {
  title: string;
  /** One sentence under the title. */
  sentence?: React.ReactNode;
  /** The fields, each with its error under it. */
  children?: React.ReactNode;
  /** The one ink button: its verb. */
  action: string;
  busy?: boolean;
  onSubmit: () => void;
  /** Under the button: another way in. */
  footer?: React.ReactNode;
  /** Of the three steps of setting up, this one: three bars under, those up to here in ink. */
  step?: 1 | 2 | 3;
  className?: string;
}

/** Signing in, arriving on an invitation, installing: Artemis, the word, a sentence, fields. */
export function SignIn({
  title,
  sentence,
  children,
  action,
  busy = false,
  onSubmit,
  footer,
  step,
  className,
}: SignInProps) {
  const t = useSharedMessages().ui.signIn;
  return (
    <main
      data-screen
      data-page
      className={cn('grid h-dvh place-items-center overflow-auto bg-white p-7', className)}
    >
      <div className="grid w-[min(400px,100%)] justify-items-center gap-2 text-center">
        <div className="h-26">
          <Artemis size={112} />
        </div>
        <Wordmark className="mb-5 leading-8" />
        <h1 className="text-balance text-title">{title}</h1>
        {sentence && <p className="text-grey">{sentence}</p>}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
          className="mt-5 grid w-full gap-4 text-left"
        >
          {children}
          <Button type="submit" variant="ink" size="large" wide busy={busy}>
            {action}
          </Button>
        </form>
        {footer && <div className="mt-4">{footer}</div>}
        {step !== undefined && (
          <div role="img" aria-label={t.step(step, 3)} className="mt-5 flex gap-2">
            {[1, 2, 3].map((n) => (
              <i
                key={n}
                className={cn('h-1 w-7 rounded-word', n <= step ? 'bg-ink' : 'bg-mist-deep')}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
