import type { NextFunction, Request, Response } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { ZodError } from 'zod';
import { env } from '../config';
import type { ValidationIssue } from '../types';
import { AppError, sendError } from '../utils';

interface NormalizedError {
  statusCode: number;
  message: string;
  data: unknown;
  isUnexpected: boolean;
}

function normalizeError(err: unknown): NormalizedError {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      message: err.message,
      data: err.data ?? null,
      isUnexpected: false,
    };
  }

  if (err instanceof ZodError) {
    const errors: ValidationIssue[] = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    return {
      statusCode: 400,
      message: 'Validation failed',
      data: { errors },
      isUnexpected: false,
    };
  }

  if (err instanceof TokenExpiredError) {
    return {
      statusCode: 401,
      message: 'Authentication token has expired',
      data: null,
      isUnexpected: false,
    };
  }

  if (err instanceof JsonWebTokenError) {
    return {
      statusCode: 401,
      message: 'Invalid authentication token',
      data: null,
      isUnexpected: false,
    };
  }

  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    return {
      statusCode: 400,
      message: 'Malformed JSON request body',
      data: null,
      isUnexpected: false,
    };
  }

  const message =
    !env.isProduction && err instanceof Error ? err.message : 'Internal Server Error';

  return {
    statusCode: 500,
    message,
    data: null,
    isUnexpected: true,
  };
}

/**
 * Global Express error-handling middleware returning unified `{ success, data, message }` JSON.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const normalized = normalizeError(err);

  if (normalized.isUnexpected && !env.isTest) {
    console.error('[ErrorHandler]', err);
  }

  sendError(res, normalized.message, normalized.statusCode, normalized.data);
}
