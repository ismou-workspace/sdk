import {
  type Entity,
  type EntityPointer,
  type EntityTypeDefinition,
  entityTypeMessages,
} from '@ismou-workspace/contracts';
import { z } from 'zod';
import { ApiError } from '../http/fetch-json.ts';
import { readEntity } from './entities.api.ts';
import type { EntitySource } from './sources.ts';
import { entityTarget } from './use-entities.ts';

/** Where something goes: a source, at its top or in a parent. */
export interface SourceDestination {
  source: EntitySource;
  parent?: { ownerId: string; id: string; via: EntityPointer | null };
}

export interface SourceMove<Data> {
  entity: Entity<Data>;
  to: SourceDestination;
  /** Creates it there, from its data and its file if any. */
  create: (entity: Entity<Data>, to: SourceDestination) => Promise<Entity<Data>>;
  /** Whether the copy read back holds what it should. */
  matches: (copy: Entity<Data>, original: Entity<Data>) => boolean;
  /**
   * `trash` when the provider has it, else `delete`. Answers what brings it back from the trash,
   * or `null` when it is gone for good.
   */
  remove: (entity: Entity<Data>) => Promise<(() => Promise<unknown>) | null>;
}

export type SourceMoveResult<Data> =
  | { status: 'moved'; copy: Entity<Data>; undo: (() => Promise<void>) | null }
  /** The original couldn't go: both exist. */
  | { status: 'copied'; copy: Entity<Data>; error: unknown }
  | {
      status: 'failed';
      /**
       * `changed`: the original was moved or removed meanwhile. `mismatch`: the copy didn't hold
       * what it should. `error`: a call failed, `error` says which way.
       */
      reason: 'changed' | 'mismatch' | 'error';
      error?: unknown;
      /** A copy that couldn't be taken back. */
      leftover: Entity<Data> | null;
    };

async function readAgain<Data>(entity: Entity<Data>): Promise<Entity<Data>> {
  return (await readEntity(entityTarget(entity), z.custom<Data>())).entity;
}

/** Copies, checks the copy, and only then removes the original. */
export async function moveAcrossSources<Data>({
  entity,
  to,
  create,
  matches,
  remove,
}: SourceMove<Data>): Promise<SourceMoveResult<Data>> {
  let original: Entity<Data>;
  try {
    original = await readAgain(entity);
  } catch (error) {
    const gone = error instanceof ApiError && error.status === 404;
    return { status: 'failed', reason: gone ? 'changed' : 'error', error, leftover: null };
  }
  if (original.parent?.id !== entity.parent?.id) {
    return { status: 'failed', reason: 'changed', leftover: null };
  }

  let created: Entity<Data>;
  try {
    created = await create(original, to);
  } catch (error) {
    return { status: 'failed', reason: 'error', error, leftover: null };
  }

  async function takeBack(reason: 'mismatch' | 'error', error?: unknown) {
    const leftover = await remove(created).then(
      () => null,
      () => created,
    );
    return { status: 'failed', reason, error, leftover } as const;
  }

  let copy: Entity<Data>;
  try {
    copy = await readAgain(created);
    if (!matches(copy, original)) return await takeBack('mismatch');
  } catch (error) {
    return await takeBack('error', error);
  }

  try {
    const restore = await remove(original);
    const undo =
      restore &&
      (async () => {
        await restore();
        await remove(copy);
      });
    return { status: 'moved', copy, undo };
  } catch (error) {
    return { status: 'copied', copy, error };
  }
}

const isHeld = (value: unknown) =>
  value !== undefined &&
  value !== null &&
  value !== false &&
  value !== '' &&
  !(Array.isArray(value) && value.length === 0);

/**
 * What the person reads before agreeing to a move: a line for each thing the type says is lost
 * that this entity holds, then the line about the shares.
 */
export function describeSourceMove(
  definition: EntityTypeDefinition,
  entity: Entity,
  {
    locale,
    kept = [],
    shares,
  }: {
    locale: string;
    /** Data fields the target keeps: what its `create` carries. */
    kept?: readonly string[];
    /** The line about the people losing access, already written; `null`: not shared. */
    shares: string | null;
  },
): string[] {
  const { texts } = entityTypeMessages(definition, locale);
  const data = entity.data as Record<string, unknown>;
  const lost = definition.lostInMove
    .filter(({ field }) => !kept.includes(field) && isHeld(data[field]))
    .map(({ message }) => texts[message] ?? message);
  return shares === null ? lost : [...lost, shares];
}
