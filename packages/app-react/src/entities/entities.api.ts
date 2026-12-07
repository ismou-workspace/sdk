import {
  APP_PROTOCOL_PATHS,
  CORE_API_PATHS,
  ENTITY_PARAMS,
  type EntityHandler,
  EntityHandlerListSchema,
  EntityKindListSchema,
  type EntityPointer,
  EntityProviderListSchema,
  type EntityRef,
  EntitySharingSchema,
  EntityTypeListSchema,
  entityListSchema,
  entityResultSchema,
  fillPath,
  formatEntityListQuery,
  formatHandleQuery,
  formatOwnedId,
  formatPointer,
  type ProviderFilter,
  type ShareInput,
} from '@ismou-workspace/contracts';
import {
  appPath,
  fetchJson,
  fetchNoContent,
  type HttpMethod,
  readApiError,
} from '@ismou-workspace/web-kit';
import type { z } from 'zod';

/*
 * The core's entity API, reached through the app's relay (`APP_PROTOCOL_PATHS.coreRelay`): the
 * same for every app and every provider, this app's own included.
 */

const API_PREFIX = '/api';

/**
 * A core API path, as the web client reaches it through its server's relay: a path on the page's
 * origin (under the app's base path), fit for `fetch` as for an `<img src>`.
 */
export function relayed(corePath: string): string {
  return appPath(`${APP_PROTOCOL_PATHS.coreRelay}${corePath.slice(API_PREFIX.length)}`);
}

/** An entity as an operation names it: its reference, and the share it is reached through. */
export interface EntityTarget extends EntityRef {
  via: EntityPointer | null;
}

function withQuery(path: string, params: Record<string, string | undefined>): string {
  const query = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => entry[1] !== undefined),
  ).toString();
  return query ? `${path}?${query}` : path;
}

function entityPath({ type, providerId, ownerId, id }: EntityRef): string {
  return relayed(fillPath(CORE_API_PATHS.entity, { type, providerId, ownerId, entityId: id }));
}

const viaParam = (via: EntityPointer | null) => ({
  [ENTITY_PARAMS.via]: via ? formatPointer(via) : undefined,
});

export function fetchEntityTypes(signal?: AbortSignal) {
  return fetchJson(relayed(CORE_API_PATHS.entityTypes), EntityTypeListSchema, { signal });
}

/**
 * Who provides each type the account's token lets this app list, in the apps' order, and whether
 * the account consented to each (it stores the account's own entities). The providers are not
 * called: their availability shows on a list.
 */
export function fetchEntityProviders(signal?: AbortSignal) {
  return fetchJson(relayed(CORE_API_PATHS.entityProviders), EntityProviderListSchema, { signal });
}

/** The apps handling actions on entities of the type (opening, previewing them...), by kind. */
export function fetchEntityHandlers(type: string, signal?: AbortSignal) {
  return fetchJson(
    relayed(fillPath(CORE_API_PATHS.entityHandlers, { type })),
    EntityHandlerListSchema,
    { signal },
  );
}

/** The kinds of entities of the type the apps support: their icons, and whether they have a template. */
export function fetchEntityKinds(type: string, signal?: AbortSignal) {
  return fetchJson(relayed(fillPath(CORE_API_PATHS.entityKinds, { type })), EntityKindListSchema, {
    signal,
  });
}

/**
 * The file name a `Content-Disposition` header gives (`filename*`, RFC 5987, before `filename`);
 * `undefined` without one.
 */
export function contentDispositionFileName(header: string | null): string | undefined {
  if (!header) return undefined;
  const extended = /filename\*\s*=\s*([^;]+)/i.exec(header)?.[1]?.trim();
  if (extended) {
    const encoded = extended.slice(extended.indexOf("''") + 2).replace(/^"|"$/g, '');
    try {
      return decodeURIComponent(encoded) || undefined;
    } catch {
      // A malformed encoding: the plain `filename` may still do.
    }
  }
  const plain = /filename\s*=\s*("((?:[^"\\]|\\.)*)"|[^;]+)/i.exec(header);
  const name = plain?.[2]?.replace(/\\(.)/g, '$1') ?? plain?.[1]?.trim();
  return name || undefined;
}

/**
 * The blank template an app offers for new entities of a kind (`hasTemplate`), in the language
 * spoken when the app has one per language: a file, named as the app names it (its extension
 * is the one new entities take).
 */
export async function fetchKindTemplate(
  type: string,
  appId: string,
  kind: string,
  locale: string,
  signal?: AbortSignal,
): Promise<File> {
  const path = relayed(fillPath(CORE_API_PATHS.entityKindTemplate, { type, appId, kind }));
  const response = await fetch(withQuery(path, { locale }), {
    credentials: 'same-origin',
    signal,
  });
  if (!response.ok) throw await readApiError(response);
  const blob = await response.blob();
  const name = contentDispositionFileName(response.headers.get('content-disposition')) ?? kind;
  return new File([blob], name, { type: blob.type });
}

/** Where a `page` action runs on an entity: the handling app's page, the entity in its query. */
export function handleUrl(
  handler: Pick<EntityHandler, 'url' | 'kind'>,
  target: Omit<EntityTarget, 'type'>,
): string {
  const query = formatHandleQuery({
    providerId: target.providerId,
    ownerId: target.ownerId,
    id: target.id,
    via: target.via ? formatPointer(target.via) : null,
    kind: handler.kind,
  });
  return `${handler.url}?${query}`;
}

export interface EntityListOptions {
  filter?: ProviderFilter;
  /** Passed on to the providers (a range of dates, a search). */
  params?: Record<string, string>;
}

/** Every entity of a type the account reaches, from every provider. */
export function listEntities<Data extends z.ZodType>(
  type: string,
  data: Data,
  { filter, params }: EntityListOptions = {},
  signal?: AbortSignal,
) {
  const query = formatEntityListQuery(filter, params);
  const path = relayed(fillPath(CORE_API_PATHS.entities, { type }));
  return fetchJson(query ? `${path}?${query}` : path, entityListSchema(data), { signal });
}

export function readEntity<Data extends z.ZodType>(
  target: EntityTarget,
  data: Data,
  signal?: AbortSignal,
) {
  return fetchJson(withQuery(entityPath(target), viaParam(target.via)), entityResultSchema(data), {
    signal,
  });
}

export interface EntityCreation {
  type: string;
  providerId: string;
  /** The parent it goes in (its owner owns the new entity), and the share reaching it. */
  parent?: { ownerId: string; id: string; via: EntityPointer | null };
  /** The type's input: JSON, or a `FormData` (a file with its fields). */
  body: unknown;
}

export function createEntity<Data extends z.ZodType>(
  { type, providerId, parent, body }: EntityCreation,
  data: Data,
) {
  const path = relayed(fillPath(CORE_API_PATHS.providerEntities, { type, providerId }));
  return fetchJson(
    withQuery(path, {
      [ENTITY_PARAMS.parent]: parent ? formatOwnedId(parent) : undefined,
      ...viaParam(parent?.via ?? null),
    }),
    entityResultSchema(data),
    { method: 'POST', body },
  );
}

export interface EntityUpdate {
  /** The type's input; nothing for a move alone. */
  body?: unknown;
  /** Another parent of the same owner it moves to. */
  parentId?: string;
}

export function updateEntity<Data extends z.ZodType>(
  target: EntityTarget,
  { body, parentId }: EntityUpdate,
  data: Data,
) {
  return fetchJson(
    withQuery(entityPath(target), { ...viaParam(target.via), [ENTITY_PARAMS.parent]: parentId }),
    entityResultSchema(data),
    { method: 'PATCH', body },
  );
}

export function deleteEntity(target: EntityTarget) {
  return fetchNoContent(withQuery(entityPath(target), viaParam(target.via)), { method: 'DELETE' });
}

/** Where one of the type's own operations answers: for a link or a picture, or to call it. */
export function entityOperationUrl(target: EntityTarget, operation: string): string {
  return withQuery(
    relayed(
      fillPath(CORE_API_PATHS.entityOperation, {
        type: target.type,
        providerId: target.providerId,
        ownerId: target.ownerId,
        entityId: target.id,
        operation,
      }),
    ),
    viaParam(target.via),
  );
}

/** Calls one of the type's own operations that answers `204 No Content`. */
export function callEntityOperation(
  target: EntityTarget,
  operation: string,
  { method = 'POST', body }: { method?: HttpMethod; body?: unknown } = {},
) {
  return fetchNoContent(entityOperationUrl(target, operation), { method, body });
}

/** Calls one of the type's own operations that answers JSON. */
export function callEntityOperationJson<Schema extends z.ZodType>(
  target: EntityTarget,
  operation: string,
  schema: Schema,
  { method = 'POST', body }: { method?: HttpMethod; body?: unknown } = {},
) {
  return fetchJson(entityOperationUrl(target, operation), schema, { method, body });
}

function sharesPath({ type, providerId, ownerId, id }: EntityRef): string {
  return relayed(
    fillPath(CORE_API_PATHS.entityShares, { type, providerId, ownerId, entityId: id }),
  );
}

function sharePath({ type, providerId, ownerId, id }: EntityRef, accountId: string): string {
  return relayed(
    fillPath(CORE_API_PATHS.entityShare, { type, providerId, ownerId, entityId: id, accountId }),
  );
}

export function fetchEntitySharing(target: EntityTarget, signal?: AbortSignal) {
  return fetchJson(withQuery(sharesPath(target), viaParam(target.via)), EntitySharingSchema, {
    signal,
  });
}

export function updateEntityShare(target: EntityTarget, accountId: string, input: ShareInput) {
  return fetchJson(
    withQuery(sharePath(target, accountId), viaParam(target.via)),
    EntitySharingSchema,
    { method: 'PUT', body: input },
  );
}

export function deleteEntityShare(target: EntityTarget, accountId: string) {
  return fetchNoContent(withQuery(sharePath(target, accountId), viaParam(target.via)), {
    method: 'DELETE',
  });
}
