import { useSharedMessages } from '@ismou-workspace/translations/react';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';

export interface Facet {
  id: string;
  label: string;
  count: number;
}

export interface SearchFacetsProps {
  /** What is searched for. */
  query: string;
  onClear: () => void;
  families: readonly Facet[];
  /** The one that is lit. */
  selected: string;
  onSelect: (id: string) => void;
  className?: string;
}

/** A search opened as a page: what is looked for, then one family at a time, with its number. */
export function SearchFacets({
  query,
  onClear,
  families,
  selected,
  onSelect,
  className,
}: SearchFacetsProps) {
  const t = useSharedMessages().ui.searchFacets;
  return (
    <div className={cn('grid min-w-0 gap-3', className)}>
      <Button
        variant="white"
        size="small"
        onClick={onClear}
        aria-label={t.stop(query)}
        className="max-w-full justify-self-start"
      >
        <MagnifyingGlassIcon aria-hidden className="size-4" />
        <span className="truncate">{t.quoted(query)}</span>
        <XIcon aria-hidden weight="bold" className="size-4" />
      </Button>
      {/* A fieldset has a smallest width of its own, which would keep the row from sliding. */}
      <fieldset
        aria-label={t.families}
        className="-m-2 flex min-w-0 gap-2 overflow-x-auto p-2 scrollbar-none phone:flex-nowrap"
      >
        {families.map((family) => {
          const lit = family.id === selected;
          return (
            <button
              key={family.id}
              type="button"
              aria-pressed={lit}
              disabled={family.count === 0}
              onClick={() => onSelect(family.id)}
              className={cn(
                'hit flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-[13px] font-medium text-small disabled:opacity-[0.38]',
                lit ? 'bg-ink text-white' : 'bg-white hoverable:shadow-lift',
              )}
            >
              {family.label}
              <span className={cn(lit ? 'text-white/70' : 'text-grey')}>{family.count}</span>
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
