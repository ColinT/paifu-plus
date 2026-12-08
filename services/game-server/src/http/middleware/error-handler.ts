import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import { HttpApiErrorCode, HttpStatus } from '@paifu/http';

/** Last middleware: JSON errors for uncaught route failures. */
export const errorHandler: ErrorRequestHandler = function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  next: NextFunction,
): void {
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
