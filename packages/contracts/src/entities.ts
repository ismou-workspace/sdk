import { z } from 'zod';
import { EntityTypeIdSchema } from './entity-types.ts';
import { WebUrlSchema } from './web-url.ts';

/*
 * Entities on the wire (see docs/architecture/entities/): the envelope the core understands,
 * around data it never reads. The data follows the entity's type package.
 */

/** An entity's id within its provider and owner: any text (a bridge keeps its source's ids). */
export const EntityIdSchema = z.string().min(1).max(300);

/** An entity of a known provider and owner: its type and id (a parent, a shared entity). */
export const EntityPointerSchema = z.object({
  type: EntityTypeIdSchema,
  id: EntityIdSchema,
});

export type EntityPointer = z.infer<typeof EntityPointerSchema>;

/** Everything naming one entity on the platform. */
export const EntityRefSchema = z.object({
  type: EntityTypeIdSchema,
  providerId: z.string().min(1),
  ownerId: z.string().min(1),
  id: EntityIdSchema,
});

export type EntityRef = z.infer<typeof EntityRefSchema>;

/** What the calling account holds on an entity, added by the core. */
export const EntityAccessSchema = z.object({
  /** Every permission of the type for its owner; otherwise those of the share. */
  permissions: z.array(z.string()),
  /** The shared entity the access comes through (itself or an ancestor); `null` for the owner. */
  via: EntityPointerSchema.nullable(),
});

export type EntityAccess = z.infer<typeof EntityAccessSchema>;

/* Provider → core: what an app's `APP_PROTOCOL_PATHS.providedEntit…` routes answer. */

const ProviderPlaceIdSchema = z.string().regex(/^[a-z0-9]{1,20}$/);

/** One of the sources a provider reaches (a bridge linked to two servers). */
export const ProviderPlaceSchema = z.object({
  /** Stable for the life of the connection. */
  id: ProviderPlaceIdSchema,
  name: z.string().trim().min(1).max(60),
  /** A path of the app; the core makes it absolute. */
  icon: z.string().startsWith('/').max(200),
  writable: z.boolean(),
  /** `false`: it didn't answer, its entities are missing. */
  available: z.boolean(),
});
export type ProviderPlace = z.infer<typeof ProviderPlaceSchema>;

/** One entity as its provider answers it: the core adds the type, provider and owner. */
export const ProviderEntitySchema = z.object({
  id: EntityIdSchema,
  /** Its parent, of the type's parent type, at the same provider and owner. */
  parentId: EntityIdSchema.nullable(),
  /** Where the provider's web client shows it, or `null`. */
  url: WebUrlSchema.nullable(),
  createdAt: z.iso.datetime({ offset: true }).nullable(),
  updatedAt: z.iso.datetime({ offset: true }).nullable(),
  data: z.unknown(),
  /** The place it is in, for a provider that has some. */
  place: ProviderPlaceIdSchema.nullable().optional(),
  /** `false`: it can't be changed, whatever the account's rights. */
  writable: z.boolean().optional(),
});

export type ProviderEntity = z.infer<typeof ProviderEntitySchema>;

export const ProviderEntityListSchema = z.object({
  entities: z.array(ProviderEntitySchema),
  /**
   * `false`: the provider offers the owner nothing of the type now (a bridge not linked, a
   * service its owner turned off). Left out: it does.
   */
  active: z.boolean().optional(),
  /** `false`: the provider only reads for the owner now. Left out: it writes what it implements. */
  writable: z.boolean().optional(),
  places: z.array(ProviderPlaceSchema).max(20).optional(),
});

export type ProviderEntityList = z.infer<typeof ProviderEntityListSchema>;

/* Core → consumer. */

/** An app providing a type, as consumers show it ("Open in Google", a storage location). */
export const ProviderSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Its home page. */
  url: WebUrlSchema,
  /** Absolute URL of its icon (`APP_PROTOCOL_PATHS.icon`). */
  iconUrl: WebUrlSchema,
  /** The operations it implements for the type (`list` and `read` always). */
  operations: z.array(z.string()),
  /** `false` when it could not be reached or answered off contract: its entities are missing. */
  available: z.boolean(),
  /**
   * The account allowed it: it stores the account's own entities, so it can take new ones. A
   * provider only holding entities shared with the account is `false`.
   */
  consented: z.boolean(),
  /** The app is a source (`settings.place: "sources"`): its things carry its mark. */
  external: z.boolean(),
  /**
   * `false` when the provider said it offers the account nothing of the type now (a bridge not
   * linked, a service turned off): consumers show it as no place of the account's, as if it
   * weren't consented.
   */
  active: z.boolean(),
  /**
   * `false`: read-only for the account now (a permission not given at Google, a source connected
   * without the right to change it).
   */
  writable: z.boolean(),
  places: z
    .array(ProviderPlaceSchema.omit({ icon: true }).extend({ iconUrl: WebUrlSchema }))
    .optional(),
});

export type ProviderSummary = z.infer<typeof ProviderSummarySchema>;

/**
 * Whether a provider is a place of the account's own (a drive, a group of calendars): it stores
 * the account's entities (`consented`) and offers them now (`active`).
 */
export function isOwnProvider(provider: Pick<ProviderSummary, 'consented' | 'active'>): boolean {
  return provider.consented && provider.active;
}

/** The envelope of an entity whose data follows `data`. */
export function entitySchema<Data extends z.ZodType>(data: Data) {
  return z.object({
    type: EntityTypeIdSchema,
    providerId: z.string(),
    ownerId: z.string(),
    id: EntityIdSchema,
    parent: EntityPointerSchema.nullable(),
    url: WebUrlSchema.nullable(),
    createdAt: z.iso.datetime({ offset: true }).nullable(),
    updatedAt: z.iso.datetime({ offset: true }).nullable(),
    data,
    place: z.string().nullable(),
    /** Down to `read` where the entity, its place or its provider isn't writable. */
    access: EntityAccessSchema,
  });
}

export const EntitySchema = entitySchema(z.unknown());

export interface Entity<Data = unknown> extends Omit<z.infer<typeof EntitySchema>, 'data'> {
  data: Data;
}

/** Every entity of a type the account reaches, from every provider. */
export function entityListSchema<Data extends z.ZodType>(data: Data) {
  return z.object({
    providers: z.array(ProviderSummarySchema),
    entities: z.array(entitySchema(data)),
  });
}

export const EntityListSchema = entityListSchema(z.unknown());

export interface EntityList<Data = unknown> {
  providers: ProviderSummary[];
  entities: Entity<Data>[];
}

/** One entity, with its provider (read, created, updated). */
export function entityResultSchema<Data extends z.ZodType>(data: Data) {
  return z.object({ provider: ProviderSummarySchema, entity: entitySchema(data) });
}

export const EntityResultSchema = entityResultSchema(z.unknown());

export interface EntityResult<Data = unknown> {
  provider: ProviderSummary;
  entity: Entity<Data>;
}

/* Query parameters. */

/**
 * Parameters the core reads on entity calls. Every other parameter of a list goes on to the
 * providers as it is (a range of dates, a `search`).
 */
export const ENTITY_PARAMS = {
  /** Lists: only these providers (comma-separated app ids). */
  only: 'only',
  /** Lists: every provider but these. */
  except: 'except',
  /** Acting through a share: `<type>:<id>` of the shared entity. */
  via: 'via',
  /** Creating in a parent (`<ownerId>:<id>`), or moving to one (`<id>`, the same owner). */
  parent: 'parent',
  /** Creating at the top: the provider's place (`ProviderPlace`). Left out: its first writable. */
  place: 'place',
} as const;

/** What the `list` of every provider of a `searchable` type takes. */
export const SEARCH_PARAMS = {
  /** Words, matched whatever the case and the accents. */
  search: 'search',
  /** At most this many, the best first. */
  limit: 'limit',
} as const;

const LIST_SEPARATOR = ',';

/** `<type>:<id>`: the type has no `:`, the id may. */
export function formatPointer({ type, id }: EntityPointer): string {
  return `${type}:${id}`;
}

export function parsePointer(value: string | undefined): EntityPointer | undefined {
  if (!value) return undefined;
  const separator = value.indexOf(':');
  const parsed = EntityPointerSchema.safeParse({
    type: value.slice(0, separator),
    id: value.slice(separator + 1),
  });
  return separator > 0 && parsed.success ? parsed.data : undefined;
}

/** A parent to create in: `<ownerId>:<id>` (owner ids have no `:`). */
export function formatOwnedId({ ownerId, id }: { ownerId: string; id: string }): string {
  return `${ownerId}:${id}`;
}

export function parseOwnedId(
  value: string | undefined,
): { ownerId: string; id: string } | undefined {
  if (!value) return undefined;
  const separator = value.indexOf(':');
  if (separator <= 0 || separator === value.length - 1) return undefined;
  return { ownerId: value.slice(0, separator), id: value.slice(separator + 1) };
}

/** Which providers a list asks. */
export interface ProviderFilter {
  only?: readonly string[];
  except?: readonly string[];
}

/** The query string of a list: the provider filter, and what goes on to the providers. */
export function formatEntityListQuery(
  { only, except }: ProviderFilter = {},
  params: Record<string, string> = {},
): string {
  const query = new URLSearchParams(params);
  if (only) query.set(ENTITY_PARAMS.only, only.join(LIST_SEPARATOR));
  if (except) query.set(ENTITY_PARAMS.except, except.join(LIST_SEPARATOR));
  return query.toString();
}

/** Reads a list query back: the provider filter, and the parameters for the providers. */
export function parseEntityListQuery(query: Record<string, string>): {
  filter: ProviderFilter;
  params: Record<string, string>;
} {
  const {
    [ENTITY_PARAMS.only]: only,
    [ENTITY_PARAMS.except]: except,
    [ENTITY_PARAMS.via]: _via,
    [ENTITY_PARAMS.parent]: _parent,
    [ENTITY_PARAMS.place]: _place,
    ...params
  } = query;
  const ids = (list: string | undefined) => list?.split(LIST_SEPARATOR).filter(Boolean);
  return { filter: { only: ids(only), except: ids(except) }, params };
}

/** Whether a filter lets a provider be asked. */
export function isProviderSelected({ only, except }: ProviderFilter, providerId: string): boolean {
  return (!only || only.includes(providerId)) && !except?.includes(providerId);
}

/* Core → provider: the access token of one call. */

/** The JWT `typ` of the access tokens the core mints for a provider (RFC 9068). */
export const PROVIDER_TOKEN_TYPE = 'at+jwt';

/**
 * The claims of a provider token beyond RFC 9068's: `sub` is the owner, `act.sub` the account
 * acting (RFC 8693) when it isn't the owner, `client_id` the consumer app, `scope` the one type
 * permission, and `within` the shared entity the call is limited to.
 */
export const ProviderTokenClaimsSchema = z.object({
  sub: z.string().min(1),
  client_id: z.string().min(1),
  scope: z.string().min(1),
  act: z.object({ sub: z.string().min(1) }).optional(),
  within: EntityPointerSchema.optional(),
});

export type ProviderTokenClaims = z.infer<typeof ProviderTokenClaimsSchema>;

/** Largest body the core passes on to a provider (a file being created, with its fields). */
export const MAX_ENTITY_BODY_BYTES = 51 * 1024 * 1024;

/*
 * Entity grants: an app exchanges an account's access token for one limited to one entity
 * (OAuth 2.0 Token Exchange, RFC 8693), for work that outlives the account's presence: an editor
 * saving a document after its last editor left. The core issues it only for permissions the
 * account holds on the entity, and accepts it on that entity's calls only.
 */
export const ENTITY_GRANT = {
  grantType: 'urn:ietf:params:oauth:grant-type:token-exchange',
  /** `subject_token_type` and `requested_token_type`. */
  tokenType: 'urn:ietf:params:oauth:token-type:access_token',
  /** The token request's parameter naming the entity: an `EntityGrantTarget` as JSON. */
  entityParam: 'ismou_entity',
  /** How long the granted token lasts. */
  ttlSeconds: 12 * 60 * 60,
} as const;

/** The entity a grant is for, and the share it is reached through. */
export const EntityGrantTargetSchema = EntityRefSchema.extend({
  via: EntityPointerSchema.nullable(),
});

export type EntityGrantTarget = z.infer<typeof EntityGrantTargetSchema>;

/**
 * The core calling a handling app's `server` action (`APP_PROTOCOL_PATHS.handledAction`): the
 * entity, its kind, and a grant (an access token for the core, limited to that entity and the
 * action's permission) the app reaches the entity with.
 */
export const HandledActionCallSchema = z.object({
  entity: EntityGrantTargetSchema,
  kind: z.string().min(1).max(40),
  grant: z.object({ accessToken: z.string().min(1), expiresAt: z.iso.datetime() }),
});

export type HandledActionCall = z.infer<typeof HandledActionCallSchema>;

/** The JWT `typ` of the tokens the core signs to call an app's `server` action. */
export const HANDLER_TOKEN_TYPE = 'ismou-handler+jwt';
