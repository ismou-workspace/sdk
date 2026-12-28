import type { ApiErrorBody, ToolEffect } from '@ismou-workspace/contracts';
import type { ErrorHandler, NotFoundHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { Logger } from './logger.ts';

/** 422: what is wrong with each field, by its id, in the person's language. */
export class FieldError extends HTTPException {
  readonly fields: Record<string, string>;

  constructor(fields: Record<string, string>, message = Object.values(fields)[0] ?? 'Invalid.') {
    super(422, { message });
    this.fields = fields;
  }
}

/** 409: a tool call would do more than the tool declares: the person is asked first. */
export class NeedsError extends HTTPException {
  readonly needs: ToolEffect;

  constructor(needs: ToolEffect, message: string) {
    super(409, { message });
    this.needs = needs;
  }
}

/**
 * Serializes every error as `ApiErrorBody`; unexpected errors are logged (to `logger`, or the
 * console without one) and hidden.
 */
export function createErrorHandler(logger?: Logger): ErrorHandler {
  return (error, context) => {
    if (error instanceof HTTPException) {
      const body: ApiErrorBody = {
        error: {
          message: error.message,
          ...(error instanceof FieldError && { fields: error.fields }),
          ...(error instanceof NeedsError && { needs: error.needs }),
        },
      };
      return context.json(body, error.status);
    }
    if (logger) {
      logger.error(
        { err: error, method: context.req.method, path: context.req.path },
        'Unexpected server error',
      );
    } else {
      console.error(error);
    }
    const body: ApiErrorBody = { error: { message: 'Unexpected server error.' } };
    return context.json(body, 500);
  };
}

export const handleError: ErrorHandler = createErrorHandler();

export const handleNotFound: NotFoundHandler = (context) => {
  const body: ApiErrorBody = {
    error: { message: `No route for ${context.req.method} ${context.req.path}.` },
  };
  return context.json(body, 404);
};
