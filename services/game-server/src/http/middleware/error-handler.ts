import type { ErrorRequestHandler } from 'express';
import { HttpApiErrorCode, HttpStatus } from '@paifu/http';

/** Last middleware: JSON errors for uncaught route failures. */
export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const message = error instanceof Error ? error.message : 'Internal server error.';
  response.status(HttpStatus.InternalServerError).json({
    error: HttpApiErrorCode.Internal,
    message,
  });
};
