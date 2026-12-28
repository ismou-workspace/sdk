import type { Entity } from '@ismou-workspace/contracts';
import type { SourceDestination } from './move-across-sources.ts';

export const MAX_COPIED_ACROSS_SOURCES = 1000;

/** More things than one copy may make. */
export class CopyTooLargeError extends Error {
  override readonly name = 'CopyTooLargeError';

  constructor() {
    super(`A copy makes ${MAX_COPIED_ACROSS_SOURCES} things at most.`);
  }
}

export interface SourceCopy {
  /** Files, or folders with everything live in them. */
  items: readonly Entity[];
  to: SourceDestination;
  /** What a folder holds; none for anything else. */
  children: (item: Entity) => Promise<Entity[]>;
  create: (item: Entity, to: SourceDestination) => Promise<Entity>;
  onProgress?: (progress: { copied: number; total: number }) => void;
  signal?: AbortSignal;
}

export interface SourceCopyResult {
  copied: number;
  total: number;
  /** The copy of the first item. */
  copy: Entity | null;
  /** What stopped it short (an `AbortError` when cancelled). */
  error?: unknown;
}

interface Tree {
  item: Entity;
  held: Tree[];
}

/**
 * Copies things, folders with their contents, one after the other. Everything is counted first:
 * what can't be read, or is too much (`CopyTooLargeError`), rejects before anything is made.
 * After that, the first failure stops it; what was copied stays, and is counted.
 */
export async function copyAcrossSources({
  items,
  to,
  children,
  create,
  onProgress,
  signal,
}: SourceCopy): Promise<SourceCopyResult> {
  let total = 0;
  async function walk(item: Entity): Promise<Tree> {
    signal?.throwIfAborted();
    total += 1;
    if (total > MAX_COPIED_ACROSS_SOURCES) throw new CopyTooLargeError();
    const held: Tree[] = [];
    for (const child of await children(item)) held.push(await walk(child));
    return { item, held };
  }
  const trees: Tree[] = [];
  for (const item of items) trees.push(await walk(item));

  let copied = 0;
  let first: Entity | null = null;
  async function place({ item, held }: Tree, into: SourceDestination): Promise<void> {
    signal?.throwIfAborted();
    const made = await create(item, into);
    first ??= made;
    copied += 1;
    onProgress?.({ copied, total });
    const parent = { ownerId: made.ownerId, id: made.id, via: made.access.via };
    for (const tree of held) await place(tree, { source: into.source, parent });
  }
  try {
    for (const tree of trees) await place(tree, to);
  } catch (error) {
    return { copied, total, copy: first, error };
  }
  return { copied, total, copy: first };
}
