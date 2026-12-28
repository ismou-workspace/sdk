import {
  APP_PROTOCOL_PATHS,
  ENTITY_PARAMS,
  type EntityPointer,
  type EntityTool,
  type EntityTypeDefinition,
  fillPath,
  MAX_ENTITY_BODY_BYTES,
  operationPermission,
  PROVIDER_TOKEN_TYPE,
  type ProvidedType,
  type ProviderEntity,
  type ProviderEntityList,
  type ProviderPlace,
  ProviderTokenClaimsSchema,
  parseScope,
  READ_PERMISSION,
  REQUIRED_OPERATIONS,
  type ReportedEntityChange,
  TOOL_CALL_PART,
  TOOL_FILE_PART,
  ToolCallSchema,
  type ToolResult,
  ToolResultSchema,
  typePermission,
} from '@ismou-workspace/contracts';
import { limitUploadSize } from '@ismou-workspace/server-kit';
import { type Context, Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import type { CoreChangesClient } from '../changes/core-changes.client.ts';
import { requireCoreToken } from '../core-token.ts';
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
  /** Creating at the top: the place asked for (`?place=`). */
  place: string | undefined;
}

/** The body of a creation, an update or an operation, read as the provider expects it. */
export interface ProviderInput {
  contentType: string | null;
  /** The body as JSON (a 400 when it isn't). */
  json(): Promise<unknown>;
  /** The body as a form (multipart: a file and its fields; a 400 when it isn't). */
  formData(): Promise<FormData>;
}

/** A call of one of the type's tools, its target already checked within the call's reach. */
export interface ToolContext {
  /** The entity acted on (a tool of `target: "entity"`). */
  entityId: string | undefined;
  /** The parent acted in (`target: "parent"`); left out: the provider's choice, at the top. */
  parentId: string | undefined;
  /** Parsed by nobody yet: the provider parses it with the tool's schema. */
  input: Record<string, unknown>;
  files: File[];
  /** The person agreed to what a first call asked for (`NeedsError`). */
  confirmed: boolean;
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
  /** What Artemis can do with the type: some of its definition's `tools`, by name. */
  tools?: Record<string, (call: ProviderCall, tool: ToolContext) => Promise<ToolResult>>;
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
  /** `false`: the owner's can't be changed (true when left out). Never asked within a share. */
  writable?(call: ProviderCall): boolean | Promise<boolean>;
  /** The sources the provider reaches for the owner. Never asked within a share. */
  places?(call: ProviderCall): ProviderPlace[] | Promise<ProviderPlace[]>;
}

/** What an app provides, by entity type id. */
export type Providers = Record<string, TypeProvider>;

interface ProviderEnv {
  Variables: { call: ProviderCall };
}

const WRITE_OPERATIONS = ['create', 'update', 'delete'] as const;

/**
 * The manifest's `provides`: by type, the operations and tools its handlers implement. Throws
 * when a type is provided without being declared, when its parent type isn't provided too, or
 * with a tool its definition lacks.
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
    const tools = Object.keys(provider.tools ?? {});
    const unknown = tools.find((tool) => !Object.hasOwn(type.tools, tool));
    if (unknown) throw new Error(`"${unknown}" is not a tool of "${typeId}".`);
    provided[typeId] = {
      operations: [
        ...REQUIRED_OPERATIONS,
        ...WRITE_OPERATIONS.filter((operation) => provider[operation] !== undefined),
        ...Object.keys(provider.operations ?? {}),
      ],
      tools,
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

const badToolCall = () => new HTTPException(400, { message: 'Expected a call of this tool.' });

/** A tool's call and files: JSON, or multipart for a tool taking files. */
async function toolCallOf(context: Context, tool: EntityTool) {
  let sent: unknown;
  let files: File[] = [];
  if (context.req.header('content-type')?.startsWith('multipart/form-data')) {
    if (!tool.files) throw badToolCall();
    const form = await context.req.formData().catch(() => undefined);
    const part = form?.get(TOOL_CALL_PART);
    const text = typeof part === 'string' ? part : await part?.text();
    try {
      sent = JSON.parse(text ?? '');
    } catch {
      throw badToolCall();
    }
    files = (form?.getAll(TOOL_FILE_PART) ?? []).filter(
      (file) => typeof file !== 'string',
    ) as File[];
  } else {
    sent = await context.req.json().catch(() => undefined);
  }
  const call = ToolCallSchema.safeParse(sent);
  const { min, max } = tool.files ?? { min: 0, max: 0 };
  if (!call.success || files.length < min || files.length > max) throw badToolCall();
  return { ...call.data, files };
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
  const readToken = requireCoreToken(oidcClient, PROVIDER_TOKEN_TYPE, ProviderTokenClaimsSchema);

  for (const [typeId, provider] of Object.entries(providers)) {
    const declared = types.find((candidate) => candidate.id === typeId);
    if (!declared) throw new Error(`Declare the type "${typeId}" in the manifest to provide it.`);
    const type: EntityTypeDefinition = declared;
    const entities = fillPath(APP_PROTOCOL_PATHS.providedEntities, { type: typeId });
    // Hono's own parameters for the entity and the operation: `fillPath` would encode them.
    const entity = `${entities}/:entityId`;
    const operation = `${entity}/operations/:operation`;

    /** Takes the call of a core token holding `permission` of the type. */
    async function admit(context: Context<ProviderEnv>, permission: string) {
      const claims = await readToken(context);
      const required = typePermission(typeId, permission);
      if (!parseScope(claims.scope).includes(required)) {
        throw new HTTPException(403, { message: `This token does not allow ${required}.` });
      }
      const { sub, act, client_id: appId, within } = claims;
      context.set('call', {
        ownerId: sub,
        actorId: act?.sub ?? sub,
        appId,
        within,
        place: undefined,
      });
    }

    const requireCore = (operationName: string) =>
      createMiddleware<ProviderEnv>(async (context, next) => {
        const permission = operationPermission(type, operationName);
        if (!permission) throw new HTTPException(404, { message: 'No such operation.' });
        await admit(context, permission);
        await next();
      });

    /** The call, with the place asked for when it creates at the top. */
    const atTop = (context: Context<ProviderEnv>): ProviderCall => ({
      ...context.get('call'),
      place: context.req.query(ENTITY_PARAMS.place) || undefined,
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
          // What the source is like, asked beside its list; a share shows only what it holds.
          const [list, writable, places] = await Promise.all([
            provider.list(call, params),
            call.within ? undefined : provider.writable?.(call),
            call.within ? undefined : provider.places?.(call),
          ]);
          return context.json({
            entities: list,
            ...(writable !== undefined && { writable }),
            ...(places && { places }),
          } satisfies ProviderEntityList);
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
        const created = await create(
          parentId === undefined ? atTop(context) : call,
          parentId ?? null,
          inputOf(context),
        );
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
    routes.post(
      `${entities}/tools/:tool`,
      limitUploadSize(MAX_ENTITY_BODY_BYTES, 'The request is too large.'),
      async (context) => {
        const name = context.req.param('tool') ?? '';
        const tool = Object.hasOwn(type.tools, name) ? type.tools[name] : undefined;
        const handler =
          provider.tools && Object.hasOwn(provider.tools, name) ? provider.tools[name] : undefined;
        if (!tool || !handler) throw new HTTPException(404, { message: 'No such tool.' });
        await admit(context, tool.permission);
        const {
          entity: entityId,
          parent: parentId,
          input,
          files,
          confirmed = false,
        } = await toolCallOf(context, tool);

        if ((tool.target === 'entity') !== (entityId !== undefined)) throw badToolCall();
        if (tool.target !== 'parent' && parentId !== undefined) throw badToolCall();
        // A share reaches inside what it shares: nothing is made beside it.
        if (context.get('call').within && tool.target !== 'entity' && parentId === undefined) {
          throw outOfReach();
        }
        const call =
          tool.target !== 'entity' && parentId === undefined ? atTop(context) : context.get('call');
        if (entityId !== undefined && !(await isReachable(call, typeId, entityId))) {
          throw outOfReach();
        }
        if (
          parentId !== undefined &&
          !(type.parent && (await isReachable(call, type.parent, parentId)))
        ) {
          throw outOfReach();
        }

        const removes = tool.effect === 'trash' || tool.effect === 'destroy';
        // Read before it goes: who shares the place it leaves hears of it.
        const leftFrom =
          removes && entityId !== undefined ? await parentIdOf(call, entityId) : undefined;
        const run = () =>
          handler(call, { entityId, parentId, input, files, confirmed }).catch((error) => {
            // The input isn't what the tool takes: whoever wrote it, the model, corrects it.
            if (!(error instanceof z.ZodError)) throw error;
            throw new HTTPException(422, { message: error.issues[0]?.message ?? 'Invalid.' });
          });
        const result = ToolResultSchema.parse(
          await (entityId === undefined ? run() : aboutEntity(call, entityId, run)),
        );
        const { entity: made } = result;
        if (made) {
          report(call, made.id, made.id === entityId ? 'updated' : 'created', made.parentId);
        } else if (entityId !== undefined) {
          if (removes) report(call, entityId, 'deleted', leftFrom ?? null);
          else report(call, entityId, 'updated');
        }
        return context.json(result satisfies ToolResult);
      },
    );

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
