import type { AddressInfo } from 'node:net';
import { serve } from '@hono/node-server';

type FetchHandler = Parameters<typeof serve>[0]['fetch'];

export interface TestServer {
  url: string;
  close(): Promise<void>;
}

/**
 * Listens on an ephemeral port. The handler is built once the URL is known,
 * because servers such as the core need their public URL at construction.
 */
export async function startTestServer(
  createHandler: (url: string) => FetchHandler,
): Promise<TestServer> {
  let handler: FetchHandler | undefined;
  const server = serve({ fetch: (request, env) => handler?.(request, env), port: 0 });
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  handler = createHandler(url);
  return {
    url,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
