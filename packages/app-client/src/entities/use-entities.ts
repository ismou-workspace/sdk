import {
  type Account,
  type Entity,
  type EntityHandler,
  type EntityKind,
  type EntityTypeDefinition,
  type EntityTypeProvider,
  operationPermission,
  type ProviderSummary,
  typePermission,
} from '@ismou-workspace/contracts';
import { keepPreviousData, type QueryClient, useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { z } from 'zod';
import { useAppSession } from '../session/use-app-session.ts';
import {
  type EntityListOptions,
  type EntityTarget,
  fetchEntityHandlers,
  fetchEntityKinds,
  fetchEntityProviders,
  fetchEntityTypes,
  fetchGivenShares,
  listEntities,
} from './entities.api.ts';

/** How long types, handlers and kinds stay fresh: they change with enrollments only. */
const TYPES_STALE_TIME_MS = 10 * 60 * 1000;

/** Query keys of the entity queries, to invalidate after a change. */
export const entityQueryKeys = {
  types: ['entity-types'] as const,
  providers: ['entity-types', 'providers'] as const,
  handlers: (type: string) => ['entity-types', type, 'handlers'] as const,
  kinds: (type: string) => ['entity-types', type, 'kinds'] as const,
  /** Every list of a type, whatever its options. */
  lists: (type: string) => ['entities', type] as const,
  list: (type: string, options: EntityListOptions) => ['entities', type, options] as const,
  /** Every entity's list of shares. */
  allSharing: ['entity-sharing'] as const,
  sharing: (type: string, key: string) => ['entity-sharing', type, key] as const,
  /** What the account shared, of every type. */
  allGivenShares: ['given-shares'] as const,
  givenShares: (type: string) => ['given-shares', type] as const,
};

/** Refetches every list of these types (after a creation, a change, a move). */
export function invalidateEntities(queryClient: QueryClient, ...types: string[]) {
  return Promise.all(
    types.map((type) => queryClient.invalidateQueries({ queryKey: entityQueryKeys.lists(type) })),
  );
}

/** Every entity type of the platform, by id: names, permissions, operations. */
export function useEntityTypes(): ReadonlyMap<string, EntityTypeDefinition> | undefined {
  const query = useQuery({
    queryKey: entityQueryKeys.types,
    queryFn: ({ signal }) => fetchEntityTypes(signal),
    staleTime: TYPES_STALE_TIME_MS,
  });
  return query.data && new Map(query.data.types.map((type) => [type.id, type]));
}

/**
 * Who provides each type this app may list, in the apps' order; `undefined` while they load. A
 * type is worth offering when one of its providers is `consented`.
 */
export function useEntityProviders():
  | readonly { type: string; provider: EntityTypeProvider }[]
  | undefined {
  const query = useQuery({
    queryKey: entityQueryKeys.providers,
    queryFn: ({ signal }) => fetchEntityProviders(signal),
    staleTime: TYPES_STALE_TIME_MS,
  });
  return query.data?.providers;
}

const NO_HANDLERS: readonly EntityHandler[] = [];

/**
 * The apps handling actions on entities of the type, by action and kind: none while they load,
 * or when the core can't tell.
 */
export function useEntityHandlers(type: string): readonly EntityHandler[] {
  const query = useQuery({
    queryKey: entityQueryKeys.handlers(type),
    queryFn: ({ signal }) => fetchEntityHandlers(type, signal),
    staleTime: TYPES_STALE_TIME_MS,
  });
  return query.data?.handlers ?? NO_HANDLERS;
}

const NO_KINDS: readonly EntityKind[] = [];

/**
 * The kinds of entities of the type the apps support, app by app in the platform's order: their
 * icons, and whether new ones can start from a template. None while they load, or when the core
 * can't tell.
 */
export function useEntityKinds(type: string): readonly EntityKind[] {
  const query = useQuery({
    queryKey: entityQueryKeys.kinds(type),
    queryFn: ({ signal }) => fetchEntityKinds(type, signal),
    staleTime: TYPES_STALE_TIME_MS,
  });
  return query.data?.kinds ?? NO_KINDS;
}

/**
 * Every entity of a type the account reaches, from every provider. With `keepPrevious`, a list
 * whose options change (a search being typed) shows the previous answer until the new one comes.
 */
export function useEntities<Data extends z.ZodType>(
  type: string,
  data: Data,
  options: EntityListOptions = {},
  { enabled = true, keepPrevious = false }: { enabled?: boolean; keepPrevious?: boolean } = {},
) {
  return useQuery({
    queryKey: entityQueryKeys.list(type, options),
    queryFn: ({ signal }) => listEntities(type, data, options, signal),
    enabled,
    placeholderData: keepPrevious ? keepPreviousData : undefined,
  });
}

const NO_SHARES: ReadonlyMap<string, readonly Account[]> = new Map();

/**
 * The account's own entities of the type it shared, and with whom, by `entityKey`: "Shared by
 * you", the faces on a card. Empty while they load.
 */
export function useGivenShares(type: string): ReadonlyMap<string, readonly Account[]> {
  const query = useQuery({
    queryKey: entityQueryKeys.givenShares(type),
    queryFn: ({ signal }) => fetchGivenShares(type, signal),
    select: ({ shares }) =>
      new Map(shares.map(({ entity, accounts }) => [entityKey(entity), accounts])),
  });
  return query.data ?? NO_SHARES;
}

/** An entity as operations name it. */
export function entityTarget(
  entity: Pick<Entity, 'type' | 'providerId' | 'ownerId' | 'id' | 'access'>,
): EntityTarget {
  return {
    type: entity.type,
    providerId: entity.providerId,
    ownerId: entity.ownerId,
    id: entity.id,
    via: entity.access.via,
  };
}

/** A key unique among the entities of a type, whatever their provider and owner. */
export function entityKey(entity: Pick<Entity, 'providerId' | 'ownerId' | 'id'>): string {
  return JSON.stringify([entity.providerId, entity.ownerId, entity.id]);
}

/**
 * Whether an operation can be offered on an entity: its provider implements it, the account
 * holds the permission it needs on the entity, and the app received that permission.
 */
export function useEntityAbility() {
  const session = useAppSession();
  return useCallback(
    (
      entity: Pick<Entity, 'type' | 'access'>,
      definition: Pick<EntityTypeDefinition, 'operations'> | undefined,
      provider: Pick<ProviderSummary, 'operations'> | undefined,
      operation: string,
    ) => {
      const permission = definition && operationPermission(definition, operation);
      return (
        permission !== undefined &&
        provider?.operations.includes(operation) === true &&
        entity.access.permissions.includes(permission) &&
        session.permissions.includes(typePermission(entity.type, permission))
      );
    },
    [session.permissions],
  );
}
