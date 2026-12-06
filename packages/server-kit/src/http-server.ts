import { serve } from '@hono/node-server';
import type { Logger } from './logger.ts';

export interface HttpServerOptions {
  /** Anything exposing a fetch handler, typically a Hono app. */
  app: { fetch: Parameters<typeof serve>[0]['fetch'] };
  port: number;
  name: string;
  /** Where lifecycle lines go. Defaults to the console. */
  logger?: Logger;
  /**
   * Called as shutdown starts, before waiting for open connections to end: end the long-lived
   * responses (server-sent events) and background work here, or the server waits for them.
   */
  onClosing?: () => void;
  /** Called once the server stopped accepting connections (close databases here). */
  onShutdown?: () => void;
}

/**
 * Starts the HTTP server and shuts it down gracefully on SIGINT / SIGTERM, and when the process
 * that started it over IPC goes (the Ismou core running an installed app, killed outright).
 */
export function startHttpServer({
  app,
  port,
  name,
  logger,
  onClosing,
  onShutdown,
}: HttpServerOptions) {
  const log = (message: string) => (logger ? logger.info(message) : console.info(message));
  const server = serve({ fetch: app.fetch, port }, (info) => {
    log(`${name} listening on http://localhost:${info.port}`);
  });

  const shutdown = (signal: NodeJS.Signals) => {
    log(`${name} received ${signal}, shutting down.`);
    onClosing?.();
    server.close(() => {
      onShutdown?.();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  if (process.channel) {
    process.channel.unref();
    process.once('disconnect', () => shutdown('SIGTERM'));
  }
  return server;
}
