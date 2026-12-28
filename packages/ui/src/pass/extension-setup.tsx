import { useSharedMessages } from '@ismou-workspace/translations/react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';
import { Counter } from '../show/counter.tsx';
import { Surface } from '../show/surface.tsx';

const STEPS = ['password', 'key', 'back'] as const;

/** The first time, the popup can fill nothing: the three steps, then it goes on by itself. */
export function ExtensionSetup({
  onCreate,
  className,
}: {
  /** Opens Pass. */
  onCreate: () => void;
  className?: string;
}) {
  const t = useSharedMessages().ui.extensionSetup;
  return (
    <Surface className={cn('grid w-95 max-w-full gap-5', className)}>
      <b className="text-balance font-medium text-subtitle">{t.title}</b>
      <ol className="grid gap-4">
        {STEPS.map((step, index) => (
          <li key={step} className="flex gap-3">
            <Counter value={index + 1} />
            <span>
              <b className="block font-medium">{t.steps[step].title}</b>
              <small className="block text-grey text-small">{t.steps[step].text}</small>
            </span>
          </li>
        ))}
      </ol>
      <Button variant="ink" onClick={onCreate} className="justify-self-start">
        {t.create}
      </Button>
    </Surface>
  );
}
