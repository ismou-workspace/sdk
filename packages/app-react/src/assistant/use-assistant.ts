import { PageActionSchema } from '@ismou-workspace/contracts';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import {
  type AssistantAction,
  type AssistantContextPiece,
  AssistantRegistry,
} from './assistant-registry.ts';

/** The page's registry, held by `PlatformProvider`. */
export const AssistantRegistryContext = createContext<AssistantRegistry | null>(null);

/** A registry for `PlatformProvider`, made once. */
export function useNewAssistantRegistry(): AssistantRegistry {
  const [registry] = useState(() => new AssistantRegistry());
  return registry;
}

/** The page's registry, for the dock. */
export function useAssistantRegistry(): AssistantRegistry | null {
  return useContext(AssistantRegistryContext);
}

/**
 * Tells the platform's assistant what this part of the page shows, while it is mounted: its
 * title, a short description and the entities it shows or has selected, for the model, in
 * English. Pieces merge in the order they mounted. Costs nothing without an assistant.
 */
export function useAssistantContext(context: AssistantContextPiece): void {
  const registry = useContext(AssistantRegistryContext);
  const [id] = useState(() => Symbol('assistant-context'));
  // Compared by value: a context written inline doesn't send again on each render.
  const serialized = JSON.stringify(context);
  useEffect(() => {
    registry?.setContext(id, JSON.parse(serialized) as AssistantContextPiece);
  }, [registry, id, serialized]);
  useEffect(() => () => registry?.setContext(id, null), [registry, id]);
}

/**
 * Offers the platform's assistant an action on this page, while it is mounted. An action only
 * changes what the page shows (navigates within the app, selects, filters, scrolls to); data
 * changes go through entities, never through an action. `input` becomes the action's JSON
 * Schema: define it once, outside the component. `run` gets input checked against it and
 * answers small JSON (or nothing); it throws to say why it can't.
 */
export function useAssistantAction<Input extends z.ZodType>({
  name,
  description,
  input,
  run,
}: AssistantAction<Input>): void {
  const registry = useContext(AssistantRegistryContext);
  const latestRun = useRef(run);
  latestRun.current = run;
  const action = useMemo(
    () =>
      PageActionSchema.parse({
        name,
        description,
        inputSchema: z.toJSONSchema(input, { io: 'input', unrepresentable: 'any' }),
      }),
    [name, description, input],
  );
  useEffect(() => {
    if (!registry) return;
    return registry.addAction(action, input, (value) =>
      latestRun.current(value as z.output<Input>),
    );
  }, [registry, action, input]);
}
