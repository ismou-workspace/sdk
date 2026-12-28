import {
  ACCOUNT_DATA_TOKEN_TYPE,
  type AccountDataKind,
  AccountDataTokenClaimsSchema,
  APP_PROTOCOL_PATHS,
  EXPORT_CONTENT_TYPE,
  type TrashEmptied,
  type UsageAnswer,
} from '@ismou-workspace/contracts';
import { type ExportFile, type Logger, tarStream } from '@ismou-workspace/server-kit';
import { type Context, Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requireCoreToken } from '../core-token.ts';
import type { OidcClient } from '../oidc/oidc.client.ts';

/** What the app answers of the data it keeps for an account. */
export interface AccountData {
  /** What the account owns there, its trash included. */
  usage?: (accountId: string) => Promise<UsageAnswer>;
  /** Files in standard formats, their paths under the app's folder, one at a time. */
  export?: (accountId: string) => AsyncIterable<ExportFile>;
  /** Deletes the trash for good; zeros when the app keeps none of its own. */
  emptyTrash?: (accountId: string) => Promise<TrashEmptied>;
}

/** What `accountData` declares in the manifest. */
export function accountDataKinds(data: AccountData): AccountDataKind[] {
  const kinds: AccountDataKind[] = [];
  if (data.usage) kinds.push('usage');
  if (data.export) kinds.push('export');
  if (data.emptyTrash) kinds.push('trash');
  return kinds;
}

export interface AccountDataRoutesOptions {
  accountData: AccountData;
  oidcClient: Pick<OidcClient, 'verifyCoreToken'>;
  logger: Logger;
}

/** The chunks as a body, read as the core takes them and stopped when it leaves. */
function bodyOf(chunks: AsyncGenerator<Uint8Array>, logger: Logger): ReadableStream<Uint8Array> {
  return new ReadableStream({
    async pull(controller) {
      try {
        const { done, value } = await chunks.next();
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (error) {
        // The answer has started: cut short, the core finds the tar truncated.
        logger.error({ err: error }, 'An export stopped half-way');
        controller.error(error);
      }
    },
    async cancel() {
      await chunks.return(undefined);
    },
  });
}

/** The routes the core calls about an account's data, each with a token for that one kind. */
export function createAccountDataRoutes({
  accountData,
  oidcClient,
  logger,
}: AccountDataRoutesOptions) {
  const readToken = requireCoreToken(
    oidcClient,
    ACCOUNT_DATA_TOKEN_TYPE,
    AccountDataTokenClaimsSchema,
  );
  async function accountOf(context: Context, kind: AccountDataKind): Promise<string> {
    context.header('Cache-Control', 'no-store');
    const { sub, scope } = await readToken(context);
    if (scope !== kind) {
      throw new HTTPException(403, { message: `This token does not allow ${kind}.` });
    }
    return sub;
  }

  const routes = new Hono();
  const { usage, export: files, emptyTrash } = accountData;
  if (usage) {
    routes.get(APP_PROTOCOL_PATHS.usage, async (context) =>
      context.json(await usage(await accountOf(context, 'usage'))),
    );
  }
  if (files) {
    routes.get(APP_PROTOCOL_PATHS.export, async (context) => {
      const accountId = await accountOf(context, 'export');
      context.header('Content-Type', EXPORT_CONTENT_TYPE);
      return context.body(bodyOf(tarStream(files(accountId)), logger));
    });
  }
  if (emptyTrash) {
    routes.post(APP_PROTOCOL_PATHS.emptyTrash, async (context) =>
      context.json(await emptyTrash(await accountOf(context, 'trash'))),
    );
  }
  return routes;
}
