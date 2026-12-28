import {
  APP_PROTOCOL_PATHS,
  DEFAULT_LOCALE,
  isLocale,
  MAX_ENTITY_BODY_BYTES,
  SETTINGS_CALL_PART,
  SETTINGS_PARAMS,
  SETTINGS_TOKEN_TYPE,
  SETTINGS_VOCABULARY,
  SettingsActionCallSchema,
  SettingsOrderSchema,
  SettingsPatchSchema,
  SettingsScopeSchema,
  SettingsTokenClaimsSchema,
  settingsFilePart,
} from '@ismou-workspace/contracts';
import { limitUploadSize, validate } from '@ismou-workspace/server-kit';
import { type Context, Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { requireCoreToken } from '../core-token.ts';
import type { OidcClient } from '../oidc/oidc.client.ts';
import type { SettingsCall } from './settings-definition.ts';
import type { SettingsHandler } from './settings-handler.ts';

export interface SettingsRoutesOptions {
  handler: SettingsHandler;
  oidcClient: Pick<OidcClient, 'verifyCoreToken'>;
}

interface SettingsEnv {
  Variables: {
    scope: 'account' | 'administration';
    call: SettingsCall;
    confirmed: string | undefined;
  };
}

const badCall = () => new HTTPException(400, { message: 'Expected an action call.' });

/** An action's call: JSON, or with files a form holding it beside one part per file. */
async function actionCallOf(context: Context) {
  const files: Record<string, File> = {};
  let sent: unknown;
  if (context.req.header('content-type')?.startsWith('multipart/form-data')) {
    const form = await context.req.formData().catch(() => undefined);
    const part = form?.get(SETTINGS_CALL_PART);
    const text = typeof part === 'string' ? part : await part?.text();
    try {
      sent = JSON.parse(text ?? '');
    } catch {
      throw badCall();
    }
    const prefix = settingsFilePart('');
    for (const [name, value] of form ?? []) {
      if (name.startsWith(prefix) && typeof value !== 'string') {
        files[name.slice(prefix.length)] = value as File;
      }
    }
  } else {
    sent = await context.req.json().catch(() => undefined);
  }
  const call = SettingsActionCallSchema.safeParse(sent);
  if (!call.success) throw badCall();
  return { call: call.data, files };
}

/**
 * The app's settings, called by the core only, each call with a token for one account and one
 * scope: both come from it, never from what is sent.
 */
export function createSettingsRoutes({ handler, oidcClient }: SettingsRoutesOptions) {
  const readToken = requireCoreToken(oidcClient, SETTINGS_TOKEN_TYPE, SettingsTokenClaimsSchema);

  const requireCore = createMiddleware<SettingsEnv>(async (context, next) => {
    context.header('Cache-Control', 'no-store');
    const scope = SettingsScopeSchema.safeParse(context.req.param('scope'));
    if (!scope.success) throw new HTTPException(404, { message: 'Not found.' });
    const claims = await readToken(context);
    if (claims.scope !== scope.data) {
      throw new HTTPException(403, { message: `This token does not allow ${scope.data}.` });
    }
    const locale = context.req.query(SETTINGS_PARAMS.locale);
    context.set('scope', scope.data);
    context.set('confirmed', claims.confirmed);
    context.set('call', {
      accountId: claims.sub,
      administrator: claims.administrator === true,
      locale: isLocale(locale) ? locale : DEFAULT_LOCALE,
      of: context.req.query(SETTINGS_PARAMS.of) || undefined,
      vocabulary: Number(context.req.query(SETTINGS_PARAMS.vocabulary)) || SETTINGS_VOCABULARY,
    });
    await next();
  });
  const limit = limitUploadSize(MAX_ENTITY_BODY_BYTES, 'The request is too large.');
  const param = (context: Context, name: string) => context.req.param(name) ?? '';

  return new Hono<SettingsEnv>()
    .get(APP_PROTOCOL_PATHS.settingsOverview, requireCore, async (context) =>
      context.json(await handler.overview(context.get('scope'), context.get('call'))),
    )
    .get(APP_PROTOCOL_PATHS.settingsPage, requireCore, async (context) =>
      context.json(
        await handler.page(context.get('scope'), param(context, 'page'), context.get('call')),
      ),
    )
    .patch(
      APP_PROTOCOL_PATHS.settingsPage,
      requireCore,
      limit,
      validate('json', SettingsPatchSchema),
      async (context) =>
        context.json(
          await handler.save(
            context.get('scope'),
            param(context, 'page'),
            context.get('call'),
            context.req.valid('json'),
          ),
        ),
    )
    .get(APP_PROTOCOL_PATHS.settingsList, requireCore, async (context) =>
      context.json(
        await handler.list(
          context.get('scope'),
          param(context, 'page'),
          param(context, 'list'),
          context.get('call'),
          {
            query: context.req.query(SETTINGS_PARAMS.query),
            filter: context.req.query(SETTINGS_PARAMS.filter),
            cursor: context.req.query(SETTINGS_PARAMS.cursor),
          },
        ),
      ),
    )
    .put(
      APP_PROTOCOL_PATHS.settingsListOrder,
      requireCore,
      limit,
      validate('json', SettingsOrderSchema),
      async (context) =>
        context.json(
          await handler.reorder(
            context.get('scope'),
            param(context, 'page'),
            param(context, 'list'),
            context.get('call'),
            context.req.valid('json').items,
          ),
        ),
    )
    .get(APP_PROTOCOL_PATHS.settingsOptions, requireCore, async (context) =>
      context.json({
        options: await handler.options(
          context.get('scope'),
          param(context, 'page'),
          param(context, 'field'),
          context.get('call'),
          context.req.query(SETTINGS_PARAMS.query) ?? '',
          context.req.query(SETTINGS_PARAMS.form),
        ),
      }),
    )
    .post(APP_PROTOCOL_PATHS.settingsAction, requireCore, limit, async (context) => {
      const { call, files } = await actionCallOf(context);
      const action = param(context, 'action');
      const answer = await handler.act(
        context.get('scope'),
        action,
        context.get('call'),
        call,
        files,
        context.get('confirmed') === action,
      );
      if (!(answer instanceof Response)) return context.json(answer);
      const file = new Response(answer.body, answer);
      file.headers.set('Cache-Control', 'no-store');
      return file;
    });
}
