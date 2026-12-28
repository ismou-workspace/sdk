import { PageActionSchema } from '@ismou-workspace/contracts';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import {
  type LocalSearch,
  type PageActionOptions,
  type PageCommandOptions,
  type PageContextPiece,
  PageRegistry,
} from './page-registry.ts';

/** The page's registry, held by `PlatformProvider`: none in a page without a bar. */
export const PageRegistryContext = createContext<PageRegistry | null>(null);

export function useNewPageRegistry(): PageRegistry {
  const [registry] = useState(() => new PageRegistry());
  return registry;
}

/**
 * Tells the bar what this part of the page shows, while it is mounted: its title, a short
 * description and the entities it shows or has selected, for Artemis, in English. Pieces merge in
 * the order they mounted.
 */
export function usePageContext(piece: PageContextPiece): void {
  const registry = useContext(PageRegistryContext);
  const [id] = useState(() => Symbol('page-context'));
  // Compared by value: a piece written inline doesn't send again on each render.
  const serialized = JSON.stringify(piece);
  useEffect(() => {
    registry?.setContext(id, JSON.parse(serialized) as PageContextPiece);
  }, [registry, id, serialized]);
  useEffect(() => () => registry?.setContext(id, null), [registry, id]);
}

/**
 * Offers Artemis an action on this page, while it is mounted. An action only changes what the
 * page shows (navigates within the app, selects, filters, scrolls to); data changes go through
 * entities, never through an action. `input` becomes the action's JSON Schema: define it once,
 * outside the component.
 */
export function usePageAction<Input extends z.ZodType>(action: PageActionOptions<Input>): void {
  const registry = useContext(PageRegistryContext);
  const latest = useRef(action);
  latest.current = action;
  const { name, description, input } = action;
  const described = useMemo(
    () =>
      PageActionSchema.parse({
        name,
        description,
        inputSchema: z.toJSONSchema(input, { io: 'input', unrepresentable: 'any' }),
      }),
    [name, description, input],
  );
  const traced = action.describe !== undefined;
  useEffect(
    () =>
      registry?.addAction({
        action: described,
        input,
        run: (value) => latest.current.run(value as z.output<Input>),
        ...(traced && {
          describe: (value: unknown, output: unknown) => {
            const { describe } = latest.current;
            if (!describe) throw new Error('The action no longer describes its runs.');
            return describe(value as z.output<Input>, output);
          },
        }),
      }),
    [registry, described, input, traced],
  );
}

/** Lists these commands in the bar while mounted. */
export function usePageCommands(commands: readonly PageCommandOptions[]): void {
  const registry = useContext(PageRegistryContext);
  const [id] = useState(() => Symbol('page-commands'));
  const latest = useRef(commands);
  latest.current = commands;
  // What the bar is told of them; `match` and `run` are read when needed.
  const listed = JSON.stringify(
    commands.map(({ name, icon, label, keywords, match }) => [
      name,
      icon,
      label,
      keywords,
      match !== undefined,
    ]),
  );
  useEffect(() => {
    registry?.setCommands(id, () => latest.current);
  }, [registry, id, listed]);
  useEffect(() => () => registry?.setCommands(id, null), [registry, id]);
}

/** Answers the bar's search from the page itself, while mounted: titles and paths only. */
export function usePageLocalSearch(search: LocalSearch): void {
  const registry = useContext(PageRegistryContext);
  const latest = useRef(search);
  latest.current = search;
  useEffect(() => registry?.addSearch(() => latest.current), [registry]);
}
