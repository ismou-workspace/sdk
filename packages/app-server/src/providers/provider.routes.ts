import {
  APP_PROTOCOL_PATHS,
  ENTITY_PARAMS,
  type EntityPointer,
  type EntityTypeDefinition,
  fillPath,
  operationPermission,
  PROVIDER_TOKEN_TYPE,
  type ProvidedType,
  type ProviderEntity,
  type ProviderEntityList,
  ProviderTokenClaimsSchema,
  parseScope,
  READ_PERMISSION,
  REQUIRED_OPERATIONS,
  type ReportedEntityChange,
  typePermission,
} from '@ismou-workspace/contracts';
import { type Context, Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import type { CoreChangesClient } from '../changes/core-changes.client.ts';
import type { OidcClient } from '../oidc/oidc.client.ts';

/**
 * One call of the core to a provider (see docs/architecture/entities/permissions-and-sharing.md):
 * the provider answers for `ownerId` only, and only for what lies `within` the shared entity.
 */
export interface ProviderCall {
  /** The account whose entities these are: the only one the provider answers for. */
  ownerId: string;
  /** The account acting: the owner, or someone the entity is shared with. */
  actorId: string;
  /** The app the call comes through (a manifest id): recorded as the creating app. */
  appId: string;
  /** When acting through a share: the shared entity, which the call never leaves. */
  within: EntityPointer | undefined;
}

/** The body of a creation, an update or an operation, read as the provider expects it. */
export interface ProviderInput {
  contentType: string | null;
  /** The body as JSON (a 400 when it isn't). */
  json(): Promise<unknown>;
  /** The body as a form (multipart: a file and its fields; a 400 when it isn't). */
  formData(): Promise<FormData>;
}

/** What an app provides of one type. `list` and `read` are required, the rest optional. */
export interface TypeProvider {
  /**
   * The owner's entities matching `params` (what the consumer passed on: a range, a search);
   * `within` a shared entity, only it and what descends from it.
   */
  list(call: ProviderCall, params: Record<string, string>): Promise<ProviderEntity[]>;
  /** Throws a 404 `HTTPException` when the owner has no such entity. */
  read(call: ProviderCall, entityId: string): Promise<ProviderEntity>;
  /** `parentId`: the parent it is created in (of the type's parent type), or `null`. */
  create?(
    call: ProviderCall,
    parentId: string | null,
    input: ProviderInput,
  ): Promise<ProviderEntity>;
  /**
   * `parentId`: the parent it moves to, when it moves; `input` is empty (`null`) for a move
   * alone.
   */
  update?(
    call: ProviderCall,
    entityId: string,
    change: { parentId: string | undefined; input: ProviderInput | null },
  ): Promise<ProviderEntity>;
  delete?(call: ProviderCall, entityId: string): Promise<void>;
  /** The type's own operations: their answer goes back to the consumer as it is. */
  operations?: Record<
    string,
    (call: ProviderCall, entityId: string, request: Request) => Promise<Response>
  >;
  /**
   * Whether the owner's entity `entityId` of this type lies within `ancestor` (an entity of this
   * type or of an ancestor type). The entity itself needs no handler: types without parents
   * leave it out.
   */
  contains?(call: ProviderCall, ancestor: EntityPointer, entityId: string): Promise<boolean>;
  /**
   * The entities the owner's entity `entityId` lies within, nearest first (its parent, of the
   * type's parent type, then the parent's own...): who holds a share on one of them hears of its
   * changes. Left out, the platform reads them parent by parent: a provider answering in one
   * query (a folder tree), or whose reads are dear (a bridge), implements it.
   */
  ancestors?(call: ProviderCall, entityId: string): Promise<EntityPointer[]>;
  /**
   * Whether the provider offers the owner anything of this type now (true when left out). A
   * bridge whose account isn't linked, or whose owner turned the service off, answers `false`:
   * the owner's lists are then empty without calling `list`, and consumers stop showing it as a
   * place of theirs (`ProviderSummary.active`). Reads and writes stay the provider's to refuse:
   * with a 409, never a 404, which would drop the entities' shares.
   */
  active?(call: ProviderCall): boolean | Promise<boolean>;
}

/** What an app provides, by entity type id. */
export type Providers = Record<string, TypeProvider>;

interface ProviderEnv {
  Variables: { call: ProviderCall };
}

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;
const WRITE_OPERATIONS = ['create', 'update', 'delete'] as const;

/**
 * The manifest's `provides`: by type, the operations its handlers implement. Throws when a type
 * is provided without being declared, or its parent type isn't provided too.
 */
export function providedTypes(
  types: readonly EntityTypeDefinition[],
  providers: Providers,
): Record<string, ProvidedType> {
  const provided: Record<string, ProvidedType> = {};
  for (const [typeId, provider] of Object.entries(providers)) {
    const type = types.find((candidate) => candidate.id === typeId);
    if (!type) throw new Error(`Declare the type "${typeId}" in the manifest to provide it.`);
    if (type.parent && !providers[type.parent]) {
      throw new Error(`Provide "${type.parent}" too: "${typeId}" lives in it.`);
    }
    provided[typeId] = {
      operations: [
        ...REQUIRED_OPERATIONS,
        ...WRITE_OPERATIONS.filter((operation) => provider[operation] !== undefined),
        ...Object.keys(provider.operations ?? {}),
      ],
    };
  }
  return provided;
}

function inputOf(context: Context): ProviderInput {
  return {
    contentType: context.req.header('content-type') ?? null,
    json: () =>
      context.req.json().catch(() => {
        throw new HTTPException(400, { message: 'Expected a JSON body.' });
      }),
    formData: () =>
      context.req.formData().catch(() => {
        throw new HTTPException(400, { message: 'Expected a form.' });
      }) as Promise<FormData>,
  };
}

const outOfReach = () => new HTTPException(404, { message: 'Not found.' });

/** The entity a call is about no longer exists: the core drops its shares on this answer only. */
const gone = () => new HTTPException(410, { message: 'It no longer exists.' });

const isNotFound = (error: unknown) => error instanceof HTTPException && error.status === 404;

export interface ProviderRoutesOptions {
  types: readonly EntityTypeDefinition[];
  providers: Providers;
  oidcClient: Pick<OidcClient, 'verifyCoreToken'>;
  changes: Pick<CoreChangesClient, 'entity'>;
}

/**
 * The routes the core calls on what the app provides (`APP_PROTOCOL_PATHS.providedEntit…`),
 * each with a token the core minted for that one call: its scope holds the permission the
 * operation needs, its `sub` the owner, its `within` the shared entity the call stays in. Each
 * write that succeeds is reported to the core (live updates): the app reports only what changes
 * otherwise.
 */
export function createProviderRoutes({
  types,
  providers,
  oidcClient,
  changes,
}: ProviderRoutesOptions) {
  const routes = new Hono<ProviderEnv>();

  for (const [typeId, provider] of Object.entries(providers)) {
    const declared = types.find((candidate) => candidate.id === typeId);
    if (!declared) throw new Error(`Declare the type "${typeId}" in the manifest to provide it.`);
    const type: EntityTypeDefinition = declared;
    const entities = fillPath(APP_PROTOCOL_PATHS.providedEntities, { type: typeId });
    // Hono's own parameters for the entity and the operation: `fillPath` would encode them.
    const entity = `${entities}/:entityId`;
    const operation = `${entity}/operations/:operation`;

    const requireCore = (operationName: string) =>
      createMiddleware<ProviderEnv>(async (context, next) => {
        const permission = operationPermission(type, operationName);
        if (!permission) throw new HTTPException(404, { message: 'No such operation.' });
        const token = context.req.header('Authorization')?.match(BEARER_PATTERN)?.[1];
        if (!token) throw new HTTPException(401, { message: 'A core token is required.' });
        const claims = ProviderTokenClaimsSchema.safeParse(
          await oidcClient.verifyCoreToken(token, PROVIDER_TOKEN_TYPE),
        );
        const required = typePermission(typeId, permission);
        if (!claims.success || !parseScope(claims.data.scope).includes(required)) {
          throw new HTTPException(403, { message: `This token does not allow ${required}.` });
        }
        const { sub, act, client_id: appId, within } = claims.data;
        context.set('call', { ownerId: sub, actorId: act?.sub ?? sub, appId, within });
        await next();
      });

    /** Whether `entityId`, of `entityType`, lies within the call's shared entity. */
    async function isReachable(call: ProviderCall, entityType: string, entityId: string) {
      const { within } = call;
      if (!within || (within.type === entityType && within.id === entityId)) return true;
      const contains = providers[entityType]?.contains;
      return contains ? contains(call, within, entityId) : false;
    }

    async function reachable(context: Context<ProviderEnv>): Promise<string> {
      const entityId = context.req.param('entityId') ?? '';
      if (!(await isReachable(context.get('call'), typeId, entityId))) throw outOfReach();
      return entityId;
    }

    /**
     * Whether the owner still has the entity, by its type's `read` (which throws a 404 when it
     * doesn't); any other failure says nothing.
     */
    async function isMissing(call: ProviderCall, entityType: string, entityId: string) {
      const read = providers[entityType]?.read;
      if (!read) return false;
      try {
        await read(call, entityId);
        return false;
      } catch (error) {
        return isNotFound(error);
      }
    }

    /**
     * Runs a handler about one entity. Its 404 may be about something else (a parent, a
     * thumbnail): it becomes a 410 only when the entity itself is missing, so that the core
     * drops shares of what is really gone, and of nothing else.
     */
    async function aboutEntity<Answer>(
      call: ProviderCall,
      entityId: string,
      handle: () => Promise<Answer>,
    ): Promise<Answer> {
      try {
        return await handle();
      } catch (error) {
        if (isNotFound(error) && (await isMissing(call, typeId, entityId))) throw gone();
        throw error;
      }
    }

    /** Where the entity lies now, before a write moves or removes it; `undefined` if unreadable. */
    async function parentIdOf(call: ProviderCall, entityId: string) {
      try {
        return (await provider.read(call, entityId)).parentId;
      } catch {
        return undefined;
      }
    }

    /** Reports a write that succeeded (never awaited: the answer doesn't wait for it). */
    function report(
      call: ProviderCall,
      id: string,
      change: ReportedEntityChange,
      parentId?: string | null,
    ) {
      void changes.entity({ type: typeId, ownerId: call.ownerId, id, change, parentId });
    }

    /** The parent asked for (`?parent=`), checked within the call's reach. */
    async function parentOf(context: Context<ProviderEnv>): Promise<string | undefined> {
      const parentId = context.req.query(ENTITY_PARAMS.parent) || undefined;
      const call = context.get('call');
      if (parentId === undefined) {
        // Only the owner creates at the top: a share reaches inside what it shares.
        return undefined;
      }
      if (!type.parent || !(await isReachable(call, type.parent, parentId))) throw outOfReach();
      return parentId;
    }

    routes
      .get(entities, requireCore('list'), async (context) => {
        const { [ENTITY_PARAMS.parent]: _parent, ...params } = context.req.query();
        const call = context.get('call');
        // The owner's own list, from a provider offering them nothing now: none, and it says so.
        if (!call.within && provider.active && !(await provider.active(call))) {
          return context.json({ entities: [], active: false } satisfies ProviderEntityList);
        }
        try {
          const list = await provider.list(call, params);
          return context.json({ entities: list } satisfies ProviderEntityList);
        } catch (error) {
          // Within a share: the shared entity may be what is gone.
          const { within } = call;
          if (within && isNotFound(error) && (await isMissing(call, within.type, within.id))) {
            throw gone();
          }
          throw error;
        }
      })
      .get(entity, requireCore('read'), async (context) => {
        const call = context.get('call');
        const entityId = await reachable(context);
        try {
          return context.json((await provider.read(call, entityId)) satisfies ProviderEntity);
        } catch (error) {
          // `read` answers 404 for an entity the owner doesn't have: it is gone.
          if (isNotFound(error)) throw gone();
          throw error;
        }
      });

    const { create, update, delete: remove } = provider;
    if (create) {
      routes.post(entities, requireCore('create'), async (context) => {
        const call = context.get('call');
        const parentId = await parentOf(context);
        if (parentId === undefined && call.within) throw outOfReach();
        if (parentId === undefined && type.parent && type.parent !== typeId) {
          throw new HTTPException(400, { message: `It is created in a ${type.parent}.` });
        }
        const created = await create(call, parentId ?? null, inputOf(context));
        report(call, created.id, 'created', created.parentId);
        return context.json(created satisfies ProviderEntity, 201);
      });
    }
    if (update) {
      routes.patch(entity, requireCore('update'), async (context) => {
        const call = context.get('call');
        const entityId = await reachable(context);
        const parentId = await parentOf(context);
        // A move leaves a place: who shares it hears of it too.
        const left = parentId === undefined ? undefined : await parentIdOf(call, entityId);
        // A move alone sends no body, hence no content type.
        const updated = await aboutEntity(call, entityId, () =>
          update(call, entityId, {
            parentId,
            input: context.req.header('content-type') ? inputOf(context) : null,
          }),
        );
        report(call, entityId, 'updated', updated.parentId);
        if (left !== undefined && left !== updated.parentId) {
          report(call, entityId, 'updated', left);
        }
        return context.json(updated satisfies ProviderEntity);
      });
    }
    if (remove) {
      routes.delete(entity, requireCore('delete'), async (context) => {
        const call = context.get('call');
        const entityId = await reachable(context);
        const parentId = await parentIdOf(call, entityId);
        await aboutEntity(call, entityId, () => remove(call, entityId));
        report(call, entityId, 'deleted', parentId ?? null);
        return context.body(null, 204);
      });
    }
    for (const [name, handler] of Object.entries(provider.operations ?? {})) {
      // Declared as a write (any permission but `read`), sent by any method but `GET`.
      const writes = operationPermission(type, name) !== READ_PERMISSION;
      routes.on(
        ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        operation.replace(':operation', name),
        requireCore(name),
        async (context) => {
          const call = context.get('call');
          const entityId = await reachable(context);
          const answer = await aboutEntity(call, entityId, () =>
            handler(call, entityId, context.req.raw),
          );
          // An operation that may write changed its entity, at least: what else it changed (a
          // copy, a folder's emails) the provider reports itself.
          if (writes && context.req.method !== 'GET' && answer.ok) {
            report(call, entityId, 'updated');
          }
          return answer;
        },
      );
    }
  }
  return routes;
}
