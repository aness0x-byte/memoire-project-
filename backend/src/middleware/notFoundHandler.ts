import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils';

/**
 * Forwards unmatched requests to the global error handler as a 404 Not Found error.
 */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404));
}
