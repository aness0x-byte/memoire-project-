import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';
import type { ValidatedRequestData } from '../types';

/**
 * Validates `req.body`, `req.query`, and `req.params` against a Zod schema.
 * Stores parsed values on `req.validated` and updates `req.body` when present.
 */
export function validate(schema: ZodType): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const result = await schema.safeParseAsync({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      next(result.error);
      return;
    }

    const parsed = result.data as ValidatedRequestData;
    req.validated = parsed;

    if (parsed.body !== undefined) {
      req.body = parsed.body;
    }

    next();
  };
}
