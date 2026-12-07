import {
  ASSISTANT_LIMITS,
  AssistantValueSchema,
  jsonByteLength,
  type PageAction,
  type PageContext,
  type PageEntity,
} from '@ismou-workspace/contracts';
import type { z } from 'zod';

/*
 * What the page tells the platform's assistant, gathered from the hooks of its components
 * (`useAssistantContext`, `useAssistantAction`): pieces of context, and actions. The dock reads it
 * and sends it to the assistant's frame; without a dock, it is a few map entries and nothing else.
 */

/** A piece of what the page shows, for the model, in English. */
export interface AssistantContextPiece {
  /** What the page is: "Week of December 7". The last piece mounted with one names the page. */
  title?: string;
  /** What it shows, in a sentence or two. The pieces' descriptions follow each other. */
  description?: string;
  /** What it shows or has selected. */
  entities?: readonly PageEntity[];
}

/** Something the page does when asked: it changes only what the page shows, never data. */
export interface AssistantAction<Input extends z.ZodType = z.ZodType> {
  /** Lowercase words joined by underscores: `show_date`. */
  name: string;
  /** What it does, for the model, in English. */
  description: string;
  /** Its input; `run` gets it checked. */
  input: Input;
  /** Does it; answers small JSON (or nothing), or throws to say why it can't. */
  run: (input: z.output<Input>) => unknown;
}

interface RegisteredAction {
  action: PageAction;
  input: z.ZodType;
  run: (input: unknown) => unknown;
}

const truncate = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length - 1)}…` : text;

const entityKey = (entity: PageEntity) =>
  JSON.stringify([entity.type, entity.providerId, entity.ownerId, entity.id]);

/** Thrown by `run`: the action ran, or not, and the assistant is told why. */
export class AssistantActionError extends Error {}

export class AssistantRegistry {
  #pieces = new Map<symbol, AssistantContextPiece>();
  #actions = new Map<string, RegisteredAction & { token: symbol }>();
  #listeners = new Set<() => void>();

  /** Sets a piece of context, kept in the order it first came; `null` removes it. */
  setContext(id: symbol, piece: AssistantContextPiece | null): void {
    if (piece) this.#pieces.set(id, piece);
    else if (!this.#pieces.delete(id)) return;
    this.#notify();
  }

  /** Offers an action, until the returned function withdraws it. A later one takes its name. */
  addAction(action: PageAction, input: z.ZodType, run: (input: unknown) => unknown): () => void {
    const token = Symbol(action.name);
    this.#actions.set(action.name, { action, input, run, token });
    this.#notify();
    return () => {
      if (this.#actions.get(action.name)?.token !== token) return;
      this.#actions.delete(action.name);
      this.#notify();
    };
  }

  /** Calls `listener` after each change; returns what stops it. */
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /**
   * What the page shows, within the bridge's limits: the last title given (the document's
   * otherwise), the descriptions in order, the entities once each (selected ones kept first when
   * there are too many), and the actions.
   */
  pageContext(fallbackTitle: string): PageContext {
    const pieces = [...this.#pieces.values()];
    const title = pieces.findLast((piece) => piece.title?.trim())?.title ?? fallbackTitle;
    const description = pieces
      .map((piece) => piece.description?.trim())
      .filter(Boolean)
      .join('\n');

    const entities = new Map<string, PageEntity>();
    for (const entity of pieces.flatMap((piece) => piece.entities ?? [])) {
      const key = entityKey(entity);
      const known = entities.get(key);
      entities.set(key, {
        ...entity,
        title: truncate(entity.title.trim(), ASSISTANT_LIMITS.titleLength),
        selected: entity.selected || (known?.selected ?? false),
      });
    }
    const ordered = [...entities.values()];
    const kept =
      ordered.length > ASSISTANT_LIMITS.entities
        ? [
            ...ordered.filter((entity) => entity.selected),
            ...ordered.filter((entity) => !entity.selected),
          ].slice(0, ASSISTANT_LIMITS.entities)
        : ordered;

    return {
      title: truncate(title.trim(), ASSISTANT_LIMITS.titleLength),
      ...(description
        ? { description: truncate(description, ASSISTANT_LIMITS.descriptionLength) }
        : {}),
      entities: kept,
      actions: [...this.#actions.values()]
        .map(({ action }) => action)
        .slice(0, ASSISTANT_LIMITS.actions),
    };
  }

  /**
   * Runs an action the assistant asked for, its input checked: answers its output, or throws an
   * `AssistantActionError` saying why it didn't run.
   */
  async runAction(name: string, input: unknown): Promise<z.output<typeof AssistantValueSchema>> {
    const registered = this.#actions.get(name);
    if (!registered) throw new AssistantActionError(`The page offers no action \`${name}\`.`);
    const parsed = registered.input.safeParse(input);
    if (!parsed.success) {
      throw new AssistantActionError(
        `Invalid input: ${parsed.error.issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`).join('; ')}`,
      );
    }
    const output = (await registered.run(parsed.data)) ?? null;
    const checked = AssistantValueSchema.safeParse(output);
    if (!checked.success) {
      throw new AssistantActionError(
        jsonByteLength(output) > ASSISTANT_LIMITS.valueBytes
          ? 'The action ran, but its answer is too large to send.'
          : 'The action ran, but its answer is not JSON.',
      );
    }
    return checked.data;
  }

  #notify() {
    for (const listener of this.#listeners) listener();
  }
}

/** Why an action failed, as the bridge carries it. */
export function actionErrorMessage(error: unknown): string {
  const message =
    error instanceof AssistantActionError
      ? error.message
      : error instanceof Error && error.message
        ? `The action failed: ${error.message}`
        : 'The action failed.';
  return truncate(message, ASSISTANT_LIMITS.errorLength);
}
