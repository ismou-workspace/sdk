import { useSharedMessages } from '@ismou-workspace/translations/react';
import { StopIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { Button } from '../act/button.tsx';
import { Artemis } from '../artemis/artemis.tsx';
import { cn } from '../lib/cn.ts';

export interface QuickPanelProps {
  /** What she has before her eyes: what was selected. */
  seen: readonly { id: string; label: string }[];
  /** Two or three questions ready to ask. */
  questions: readonly string[];
  onAsk: (question: string) => void;
  /** What she asks before a question, in place of the usual words. */
  prompt?: string | undefined;
  /** She is looking: the answer isn't there, and can be stopped. */
  working?: boolean;
  /** What she is doing meanwhile, under "Looking". */
  activity?: string | undefined;
  onStop?: () => void;
  /** Her answer, in place. */
  answer?: React.ReactNode;
  /** Goes on with her, on her page. */
  onContinue?: () => void;
  className?: string;
}

/**
 * Speaking to her about things one selected, without leaving the page: what she sees, ready
 * questions, the answer in place. `Ctrl J`, or a touch on Artemis.
 */
export function QuickPanel({
  seen,
  questions,
  onAsk,
  prompt,
  working = false,
  activity,
  onStop,
  answer,
  onContinue,
  className,
}: QuickPanelProps) {
  const t = useSharedMessages().ui.quickPanel;
  return (
    <section
      data-surface
      data-over
      aria-label={t.label}
      className={cn('animate-rise rounded-box bg-white p-2 shadow-float', className)}
    >
      <div className="flex gap-3 p-3">
        <Artemis
          size={44}
          state={working ? 'thinks' : answer ? 'shows' : 'waits'}
          follows={false}
        />
        <div className="min-w-0 flex-1">
          {!working && seen.length > 0 && (
            <ul className="flex flex-wrap gap-2 pt-2">
              {seen.map((thing) => (
                <li
                  key={thing.id}
                  className="flex h-8 max-w-50 items-center rounded-full bg-mist px-[13px] font-medium text-small"
                >
                  <span className="truncate">{thing.label}</span>
                </li>
              ))}
            </ul>
          )}
          {working ? (
            <div className="flex items-center justify-between gap-2 pt-2">
              <div role="status" className="text-grey">
                <p>{t.looking}</p>
                {activity && <p className="text-small">{activity}</p>}
              </div>
              {onStop && (
                <Button size="small" onClick={onStop}>
                  <StopIcon aria-hidden weight="fill" className="size-4" />
                  {t.stop}
                </Button>
              )}
            </div>
          ) : answer ? (
            <div role="status" className="grid gap-3 pt-2">
              {answer}
              {onContinue && (
                <div>
                  <Button onClick={onContinue}>{t.continue}</Button>
                </div>
              )}
            </div>
          ) : (
            <>
              <p className="pt-2">{prompt ?? t.prompt}</p>
              <div className="flex flex-wrap gap-2 pt-3">
                {questions.map((question) => (
                  <Button key={question} onClick={() => onAsk(question)}>
                    {question}
                  </Button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
