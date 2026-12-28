import {
  BAR_LIMITS,
  BarValueSchema,
  jsonByteLength,
  type LocalResult,
  LocalResultSchema,
  type PageAction,
  type PageCommand,
  PageCommandSchema,
  type PageContext,
  type PageEntity,
  type PlatformIcon,
} from '@ismou-workspace/contracts';
import type { z } from 'zod';

/*
 * What the page tells the bar, gathered from the hooks of its components: pieces of context,
 * actions, commands and local searches. The bar's bridge reads it and sends it to the core's
 * page; without a bar, it is a few map entries and nothing else.
 */

/** A piece of what the page shows, for the model, in English. */
export interface PageContextPiece {
  /** What the page is: "Week of December 7". The last piece mounted with one names the page. */
  title?: string;
  /** What it shows, in a sentence or two. The pieces' descriptions follow each other. */
  description?: string;
  /** What it shows or has selected. */
  entities?: readonly PageEntity[];
}

/** The words of an action's trace, and the page's action that reverses it. */
export interface ActionTraceWords {
  /** In the person's language: "Went to 14 October". */
  label: string;
  undo?: { action: string; input: unknown };
}

/** Something the page does when asked: it changes only what the page shows, never data. */
export interface PageActionOptions<Input extends z.ZodType = z.ZodType> {
  /** Lowercase words joined by underscores: `show_date`. */
  name: string;
  /** What it does, for the model, in English. */
  description: string;
  /** Its input; `run` gets it checked. */
  input: Input;
  /** Does it; answers small JSON (or nothing), or throws to say why it can't. */
  run: (input: z.output<Input>) => unknown;
  /** How the trace of a run reads, and what undoes it. */
  describe?: (input: z.output<Input>, output: unknown) => ActionTraceWords;
}

/** Something the person can do on this page, listed in the bar. */
export interface PageCommandOptions {
  /** Lowercase words joined by underscores: `empty_trash`. */
  name: string;
  icon: PlatformIcon;
  /** In the person's language. */
  label: string;
  keywords?: readonly string[];
  /** Given: offered only for texts it answers, with these words. */
  match?: (text: string) => { label: string; hint?: string } | null;
  run: (text: string) => void | Promise<void>;
}

/** What the page looks into itself (Pass): the server never sees the query's results. */
export type LocalSearch = (query: string) =>
  | { locked: true }
  | {
      locked: false;
      results: readonly { title: string; path: string; icon?: PlatformIcon }[];
    };

export interface RegisteredAction {
  action: PageAction;
  input: z.ZodType;
  run: (input: unknown) => unknown;
  describe?: ((input: unknown, output: unknown) => ActionTraceWords) | undefined;
}

export interface ActionRun {
  output: z.output<typeof BarValueSchema>;
  label?: string;
  undo?: { action: string; input: z.output<typeof BarValueSchema> };
}

/** Thrown by `run`: the action ran, or not, and the bar is told why. */
export class PageActionError extends Error {}

const truncate = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length - 1)}…` : text;

const entityKey = (entity: PageEntity) =>
  JSON.stringify([entity.type, entity.providerId, entity.ownerId, entity.id]);

export class PageRegistry {
  #pieces = new Map<symbol, PageContextPiece>();
  #actions = new Map<string, RegisteredAction & { token: symbol }>();
  #commands = new Map<symbol, () => readonly PageCommandOptions[]>();
  #searches = new Map<symbol, () => LocalSearch>();
  #listeners = new Set<() => void>();

  /** Sets a piece of context, kept in the order it first came; `null` removes it. */
  setContext(id: symbol, piece: PageContextPiece | null): void {
    if (piece) this.#pieces.set(id, piece);
    else if (!this.#pieces.delete(id)) return;
    this.#notify();
  }

  /** Offers an action, until the returned function withdraws it. A later one takes its name. */
  addAction(registered: RegisteredAction): () => void {
    const { name } = registered.action;
    const token = Symbol(name);
    this.#actions.set(name, { ...registered, token });
    this.#notify();
    return () => {
      if (this.#actions.get(name)?.token !== token) return;
      this.#actions.delete(name);
      this.#notify();
    };
  }

  /** Sets a set of commands, read when needed; call again when their words change. */
  setCommands(id: symbol, commands: (() => readonly PageCommandOptions[]) | null): void {
    if (commands) this.#commands.set(id, commands);
    else if (!this.#commands.delete(id)) return;
    this.#notify();
  }

  addSearch(search: () => LocalSearch): () => void {
    const id = Symbol('local-search');
    this.#searches.set(id, search);
    this.#notify();
    return () => {
      this.#searches.delete(id);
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
   * there are too many), the actions, and the commands offered for any text.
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
      entities.set(key, {
        ...entity,
        title: truncate(entity.title.trim(), BAR_LIMITS.titleLength),
        selected: entity.selected || (entities.get(key)?.selected ?? false),
      });
    }
    const all = [...entities.values()];
    const kept =
      all.length > BAR_LIMITS.entities
        ? [
            ...all.filter((entity) => entity.selected),
            ...all.filter((entity) => !entity.selected),
          ].slice(0, BAR_LIMITS.entities)
        : all;

    return {
      title: truncate(title.trim(), BAR_LIMITS.titleLength),
      ...(description ? { description: truncate(description, BAR_LIMITS.descriptionLength) } : {}),
      entities: kept,
      actions: [...this.#actions.values()].map(({ action }) => action).slice(0, BAR_LIMITS.actions),
      commands: this.#listedCommands(),
      localSearch: this.#searches.size > 0 || this.#allCommands().some((command) => command.match),
    };
  }

  /**
   * Runs an action Artemis asked for, its input checked: answers its output and trace, or throws
   * a `PageActionError` saying why it didn't run.
   */
  async runAction(name: string, input: unknown): Promise<ActionRun> {
    const registered = this.#actions.get(name);
    if (!registered) throw new PageActionError(`The page offers no action \`${name}\`.`);
    const parsed = registered.input.safeParse(input);
    if (!parsed.success) {
      const issues = parsed.error.issues.map(
        (issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`,
      );
      throw new PageActionError(`Invalid input: ${issues.join('; ')}`);
    }
    const output = (await registered.run(parsed.data)) ?? null;
    const checked = BarValueSchema.safeParse(output);
    if (!checked.success) {
      throw new PageActionError(
        jsonByteLength(output) > BAR_LIMITS.valueBytes
          ? 'The action ran, but its answer is too large to send.'
          : 'The action ran, but its answer is not JSON.',
      );
    }
    const words = registered.describe?.(parsed.data, output);
    const undoInput = words?.undo && BarValueSchema.safeParse(words.undo.input);
    return {
      output: checked.data,
      ...(words && { label: truncate(words.label.trim(), 120) }),
      ...(words?.undo &&
        undoInput?.success && { undo: { action: words.undo.action, input: undoInput.data } }),
    };
  }

  /** Runs a command the person picked, with what was typed for one found by searching. */
  async runCommand(name: string, text = ''): Promise<void> {
    const command = this.#allCommands().find((candidate) => candidate.name === name);
    if (!command) throw new PageActionError(`The page offers no command \`${name}\`.`);
    await command.run(text);
  }

  /** The commands answering the text, then what the page finds itself. */
  localSearch(query: string): { locked: boolean; results: LocalResult[] } {
    const candidates: unknown[] = [];
    for (const command of this.#allCommands()) {
      const match = command.match?.(query);
      if (!match) continue;
      candidates.push({
        title: truncate(match.label, BAR_LIMITS.titleLength),
        subtitle: match.hint ? truncate(match.hint, BAR_LIMITS.titleLength) : null,
        icon: command.icon,
        command: command.name,
      });
    }
    for (const search of this.#searches.values()) {
      const found = search()(query);
      if (found.locked) return { locked: true, results: [] };
      for (const result of found.results) {
        candidates.push({
          title: truncate(result.title, BAR_LIMITS.titleLength),
          subtitle: null,
          icon: result.icon ?? 'dot',
          path: result.path,
        });
      }
    }
    // A result the bridge would refuse is left out, rather than all of them with it.
    const results = candidates.flatMap((candidate) => {
      const parsed = LocalResultSchema.safeParse(candidate);
      return parsed.success ? [parsed.data] : [];
    });
    return { locked: false, results: results.slice(0, BAR_LIMITS.localResults) };
  }

  #allCommands(): PageCommandOptions[] {
    const byName = new Map<string, PageCommandOptions>();
    for (const commands of this.#commands.values()) {
      for (const command of commands()) byName.set(command.name, command);
    }
    return [...byName.values()];
  }

  #listedCommands(): PageCommand[] {
    return this.#allCommands()
      .flatMap((command) => {
        if (command.match) return [];
        const parsed = PageCommandSchema.safeParse({
          name: command.name,
          icon: command.icon,
          label: truncate(command.label.trim(), 60),
          keywords: (command.keywords ?? []).slice(0, 10).map((word) => truncate(word, 30)),
        });
        return parsed.success ? [parsed.data] : [];
      })
      .slice(0, BAR_LIMITS.commands);
  }

  #notify() {
    for (const listener of this.#listeners) listener();
  }
}

/** Why an action or a command failed, as the bridge carries it. */
export function actionErrorMessage(error: unknown): string {
  const message =
    error instanceof PageActionError
      ? error.message
      : error instanceof Error && error.message
        ? `The action failed: ${error.message}`
        : 'The action failed.';
  return truncate(message, BAR_LIMITS.errorLength);
}
