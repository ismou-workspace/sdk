import { type EntitySource, isHomeSource } from '@ismou-workspace/app-client';
import type { Entity } from '@ismou-workspace/contracts';
import { type MenuItem, useSourceFilterItems } from '@ismou-workspace/ui';
import { StackIcon } from '@phosphor-icons/react';
import { useSearchParams } from 'react-router';

/** Where the choice lives in the address: `?source=<key>`. */
export const SOURCE_PARAM = 'source';

/**
 * Whether an entity is in the source chosen: `all`, `home` (what `isHome` says), or a source's
 * key.
 */
export function inSource(
  entity: Pick<Entity, 'providerId' | 'place'>,
  chosen: string,
  sources: readonly EntitySource[],
  isHome: (providerId: string) => boolean,
): boolean {
  if (chosen === 'home') return isHome(entity.providerId);
  const source = sources.find((candidate) => candidate.key === chosen);
  return !source || (source.providerId === entity.providerId && source.placeId === entity.place);
}

/** The sources as lines of `Display`'s "Show" part: none when there is one source only. */
export function useSourceItems(
  sources: readonly EntitySource[],
  isHome: (providerId: string) => boolean,
  chosen: string,
  choose: (source: string) => void,
): MenuItem[] {
  const elsewhere = sources.filter((source) => !isHome(source.providerId));
  return useSourceFilterItems(
    sources.length > 1
      ? elsewhere.map(({ key, name }) => ({ id: key, label: name, icon: StackIcon }))
      : [],
    chosen,
    choose,
  );
}

/**
 * Which source a list shows: `items` for `Display` (`active` when something is hidden), and
 * whether an entity is shown. `sources` are `sourcesOf` the list's providers.
 */
export function useSourceFilter(
  sources: readonly EntitySource[],
  appId: string,
): {
  items: MenuItem[];
  active: boolean;
  shows: (entity: Pick<Entity, 'providerId' | 'place'>) => boolean;
} {
  const [params, setParams] = useSearchParams();
  const asked = params.get(SOURCE_PARAM) ?? 'all';
  const known = asked === 'home' || sources.some((source) => source.key === asked);
  const chosen = known && sources.length > 1 ? asked : 'all';
  const isHome = (providerId: string) =>
    sources.some((source) => source.providerId === providerId && isHomeSource(source, appId));
  const items = useSourceItems(sources, isHome, chosen, (source) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (source === 'all') next.delete(SOURCE_PARAM);
      else next.set(SOURCE_PARAM, source);
      return next;
    }),
  );
  return {
    items,
    active: chosen !== 'all',
    shows: (entity) => inSource(entity, chosen, sources, isHome),
  };
}
