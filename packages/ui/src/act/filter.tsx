import { useSharedMessages } from '@ismou-workspace/translations/react';
import { type Icon, XIcon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';
import { Dot, type DotTint } from '../show/dot.tsx';
import { Button } from './button.tsx';

/** A row of pills that slides on a phone, never two rows. Its margin keeps the reach of each. */
const slide =
  'flex flex-wrap gap-2 phone:-mx-2 phone:flex-nowrap phone:overflow-x-auto phone:px-2 phone:py-1.5 phone:scrollbar-none';

export const pill =
  'hit inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-mist px-[13px] font-medium text-small transition-[background-color,opacity] duration-quick aria-pressed:bg-ink aria-pressed:text-white disabled:cursor-default disabled:opacity-[0.38]';

export interface FilterProps<V extends string> {
  /** A colour dot in place of the icon: a calendar's. */
  options: { value: V; label: string; icon?: Icon; dot?: DotTint }[];
  /** Those lit. */
  value: readonly V[];
  onToggle: (value: V) => void;
  label: string;
  className?: string;
}

/** Pills one lights to see fewer things. Lit, one is ink. */
export function Filter<V extends string>({
  options,
  value,
  onToggle,
  label,
  className,
}: FilterProps<V>) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: buttons that go together, not form fields.
    <div role="group" aria-label={label} className={cn(slide, className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value.includes(option.value)}
          onClick={() => onToggle(option.value)}
          className={pill}
        >
          {option.dot ? (
            <Dot tint={option.dot} />
          ) : (
            option.icon && (
              <option.icon
                aria-hidden
                weight={value.includes(option.value) ? 'fill' : 'regular'}
                className="size-4"
              />
            )
          )}
          {option.label}
        </button>
      ))}
    </div>
  );
}

export interface FilterTagsProps {
  tags: { id: string; label: string; icon?: Icon; onRemove: () => void }[];
  className?: string;
}

/** What is being filtered, under the words: one white pill each, with its cross. */
export function FilterTags({ tags, className }: FilterTagsProps) {
  const t = useSharedMessages().ui.filter;
  if (tags.length === 0) return null;
  return (
    <div className={cn(slide, className)}>
      {tags.map((tag) => (
        <Button
          key={tag.id}
          variant="white"
          size="small"
          icon={tag.icon}
          aria-label={t.remove(tag.label)}
          onClick={tag.onRemove}
          className="shadow-rest"
        >
          {tag.label}
          <XIcon aria-hidden weight="bold" className="size-4" />
        </Button>
      ))}
    </div>
  );
}
