import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowLeftIcon, CaretRightIcon, DotsThreeIcon, XIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { Button } from '../act/button.tsx';
import { useDropPlace } from '../act/drag.tsx';
import { IconButton } from '../act/icon-button.tsx';
import { Menu } from '../act/menu.tsx';
import { cn } from '../lib/cn.ts';
import type { Action, MenuItem } from '../lib/types.ts';

/** How many actions stand beside the name; the others are behind three dots. */
const SHOWN = 2;

export interface PageHeadProps {
  /** The thing's name, in place of the word; a field where it is written in place. */
  title: React.ReactNode;
  onBack: () => void;
  /** Above the name, where the thing is, the nearest last. */
  path?: readonly { label: string; onSelect?: () => void; drop?: string }[];
  /** One sentence below the name. */
  sentence?: React.ReactNode;
  actions?: readonly Action[];
  /** Icon buttons after the actions: a star, a call. */
  tools?: React.ReactNode;
  /** The three dots' lines; without them, the actions past the second go there. */
  menu?: MenuItem[];
  /** A search under way, as a pill with its cross. */
  search?: { text: string; onClear: () => void };
  /** After the actions: the account. */
  account?: React.ReactNode;
  className?: string;
}

/** A step of the path; things held may be dropped on it when it has a place. */
function Step({ step }: { step: NonNullable<PageHeadProps['path']>[number] }) {
  const { ref, aimed } = useDropPlace(step.drop ?? `step:${step.label}`, {
    disabled: step.drop === undefined,
  });
  if (!step.onSelect) return <span>{step.label}</span>;
  return (
    <button
      ref={ref}
      type="button"
      onClick={step.onSelect}
      className={cn(
        'relative rounded-word decoration-[1.5px] after:absolute after:inset-x-0 after:-inset-y-3 underline-offset-4 hoverable:underline',
        aimed && 'bg-ink px-2 text-white',
      )}
    >
      {step.label}
    </button>
  );
}

/** The head of a thing one has gone into: back, its name, and at most two worded actions. */
export function PageHead({
  title,
  onBack,
  path = [],
  sentence,
  actions = [],
  tools,
  menu,
  search,
  account,
  className,
}: PageHeadProps) {
  const t = useSharedMessages().ui.pageHead;
  const common = useSharedMessages().common;
  const shown = actions.slice(0, SHOWN);
  const more: MenuItem[] = [
    ...actions.slice(SHOWN).map((action) => ({
      id: action.id,
      label: action.label,
      ...(action.icon && { icon: action.icon }),
      ...(action.danger && { danger: true }),
      onSelect: () => void action.onAct(),
    })),
    ...(menu ?? []),
  ];
  return (
    <header
      data-on-light
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 py-7 phone:grid-cols-[auto_1fr] phone:gap-x-2 phone:gap-y-3 phone:pt-3 phone:pb-5',
        className,
      )}
    >
      <IconButton
        icon={ArrowLeftIcon}
        weight="bold"
        label={common.back}
        variant="white"
        onClick={onBack}
        className="mt-1"
      />
      <div className="min-w-0 phone:col-span-2 phone:row-start-2">
        {path.length > 0 && (
          <nav aria-label={t.path} className="flex flex-wrap items-center gap-1 text-small">
            {path.map((step, index) => (
              <span key={step.label} className="flex items-center gap-1">
                {index > 0 && <CaretRightIcon aria-hidden className="size-3.5" />}
                <Step step={step} />
              </span>
            ))}
          </nav>
        )}
        <h1 className="wrap-anywhere text-balance text-display phone:text-display-phone">
          {title}
        </h1>
        {sentence && <p className="mt-2">{sentence}</p>}
        {search && (
          <p className="mt-2 inline-flex h-8 max-w-full items-center gap-1 rounded-full bg-white pl-3 font-medium text-small shadow-rest">
            <span className="truncate">{search.text}</span>
            <IconButton
              icon={XIcon}
              weight="bold"
              size="small"
              label={t.clearSearch}
              onClick={search.onClear}
            />
          </p>
        )}
      </div>
      <div className="flex h-13 items-center gap-2 phone:gap-1 phone:col-start-2 phone:row-start-1 phone:mt-1 phone:h-11 phone:justify-self-end">
        {shown.map((action) => (
          <Button
            key={action.id}
            variant="white"
            {...(action.icon && { icon: action.icon })}
            onClick={() => void action.onAct()}
            // A phone has no room for words beside its icon.
            className={action.icon && 'phone:w-11 phone:px-0'}
          >
            <span className={cn(action.icon && 'phone:sr-only')}>{action.label}</span>
          </Button>
        ))}
        {tools}
        {more.length > 0 && (
          <Menu
            align="end"
            items={more}
            trigger={<IconButton icon={DotsThreeIcon} weight="bold" label={common.moreActions} />}
          />
        )}
        {account}
      </div>
    </header>
  );
}
