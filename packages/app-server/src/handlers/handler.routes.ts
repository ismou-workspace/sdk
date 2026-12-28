import {
  APP_PROTOCOL_PATHS,
  type AppManifestDeclaration,
  entityAction,
  fillPath,
  HANDLER_TOKEN_TYPE,
  type HandledActionCall,
  HandledActionCallSchema,
} from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { requireCoreToken } from '../core-token.ts';
import type { OidcClient } from '../oidc/oidc.client.ts';

/** A `server` action the core asks the app to run, and who asked for it. */
export interface HandledAction extends HandledActionCall {
  /** The app that asked the core (a consumer for its account, or the entity's provider). */
  callerAppId: string;
}

/**
 * Runs a `server` action on the call's entity, reaching it with `call.grant` (through
 * `platform.core.withToken`); its answer goes back to the caller as it is. The request's JSON
 * body is read already: it is the call.
 */
export type ActionHandler = (call: HandledAction, request: Request) => Promise<Response>;

/** The app's `server` actions, by entity type id then by action, as its manifest `handles` them. */
export type Handlers = Record<string, Record<string, ActionHandler>>;

/** The claims of the token the core signs to call a `server` action. */
const HandlerTokenClaimsSchema = z.object({
  sub: z.string().min(1),
  client_id: z.string().min(1),
});

/** The `server` actions a manifest handles, as `<type> <action>` keys. */
function serverActionsOf(manifest: AppManifestDeclaration): Set<string> {
  const actions = new Set<string>();
  for (const [typeId, handled] of Object.entries(manifest.handles ?? {})) {
    const type = manifest.types.find((candidate) => candidate.id === typeId);
    for (const action of Object.keys(handled)) {
      if (type && entityAction(type, action)?.target === 'server')
        actions.add(`${typeId} ${action}`);
    }
  }
  return actions;
}

/**
 * Throws when the handlers and the manifest's `handles` disagree: a handler of an action the
 * manifest doesn't handle, or isn't a `server` one; a `server` action handled with no handler.
 */
export function checkHandlers(manifest: AppManifestDeclaration, handlers: Handlers) {
  const declared = serverActionsOf(manifest);
  for (const [typeId, actions] of Object.entries(handlers)) {
    for (const action of Object.keys(actions)) {
      if (!declared.delete(`${typeId} ${action}`)) {
        throw new Error(
          `Handle the server action "${action}" of "${typeId}" in the manifest to give it a handler.`,
        );
      }
    }
  }
  const [missing] = declared;
  if (missing) {
    const [typeId, action] = missing.split(' ');
    throw new Error(
      `Give the server action "${action}" of "${typeId}" a handler: the manifest handles it.`,
    );
  }
}

export interface HandlerRoutesOptions {
  manifest: AppManifestDeclaration;
  handlers: Handlers;
  oidcClient: Pick<OidcClient, 'verifyCoreToken'>;
}

/**
 * The app's `server` actions (`APP_PROTOCOL_PATHS.handledAction`), called by the core only, with
 * a token it signed for this app (`HANDLER_TOKEN_TYPE`): the call names the entity, its kind, and
 * a grant of that entity for this app.
 */
export function createHandlerRoutes({ manifest, handlers, oidcClient }: HandlerRoutesOptions) {
  checkHandlers(manifest, handlers);
  const routes = new Hono();
  const readToken = requireCoreToken(oidcClient, HANDLER_TOKEN_TYPE, HandlerTokenClaimsSchema);

  for (const [typeId, actions] of Object.entries(handlers)) {
    for (const [action, handler] of Object.entries(actions)) {
      const kinds = manifest.handles?.[typeId]?.[action] ?? [];
      routes.post(
        fillPath(APP_PROTOCOL_PATHS.handledAction, { type: typeId, action }),
        async (context) => {
          const claims = await readToken(context);
          const call = HandledActionCallSchema.safeParse(
            await context.req.json().catch(() => undefined),
          );
          if (!call.success || call.data.entity.type !== typeId) {
            throw new HTTPException(400, { message: 'Expected a call of this action.' });
          }
          if (!kinds.includes(call.data.kind)) {
            throw new HTTPException(404, {
              message: `This app does not handle \`${call.data.kind}\`.`,
            });
          }
          return handler({ ...call.data, callerAppId: claims.client_id }, context.req.raw);
        },
      );
    }
  }
  return routes;
}
