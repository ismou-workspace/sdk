/** The most actions that can still be undone. */
export const UNDO_DEPTH = 20;

/** A real inverse call of something done, run once. */
export interface UndoEntry {
  undo: () => Promise<unknown>;
  /** The toast that offers it. */
  toastId: string;
  run: boolean;
}

/** What can be undone, the last first: one for the window. */
export class UndoStack {
  #entries: UndoEntry[] = [];

  push(entry: UndoEntry): void {
    this.#entries = [...this.#entries.slice(1 - UNDO_DEPTH), entry];
  }

  /** Forgets them all, with what their inverses hold. */
  clear(): void {
    this.#entries = [];
  }

  /** The last one not run yet, taken off. */
  pop(): UndoEntry | undefined {
    let entry = this.#entries.pop();
    // Run from its toast meanwhile: the one before it is next.
    while (entry?.run) entry = this.#entries.pop();
    return entry;
  }
}
