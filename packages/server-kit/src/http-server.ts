import type { Server } from 'node:http';
import { serve } from '@hono/node-server';
import type { Logger } from './logger.ts';

/**
 * Shutting down, open requests get this long to end: past it, every connection still open closes
 * (a stream nobody ended, a client keeping its connection alive).
 */
const SHUTDOWN_GRACE_MS = 5000;

export interface HttpServerOptions {
  /** Anything exposing a fetch handler, typically a Hono app. */
  app: { fetch: Parameters<typeof serve>[0]['fetch'] };
  port: number;
  name: string;
  /** Where lifecycle lines go. Defaults to the console. */
  logger?: Logger;
  /**
   * Called as shutdown starts, before waiting for open connections to end: end the long-lived
   * responses (server-sent events) and background work here. Whatever is still open after
   * `SHUTDOWN_GRACE_MS` is closed anyway.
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

  let closing = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (closing) return;
    closing = true;
    log(`${name} received ${signal}, shutting down.`);
    onClosing?.();
    server.close(() => {
      onShutdown?.();
      process.exit(0);
    });
    // Idle keep-alive connections would hold `close` back; long-lived answers get the grace.
    const http = server as Server;
    http.closeIdleConnections?.();
    setTimeout(() => http.closeAllConnections?.(), SHUTDOWN_GRACE_MS).unref();
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  if (process.channel) {
    process.channel.unref();
    process.once('disconnect', () => shutdown('SIGTERM'));
  }
  return server;
}
