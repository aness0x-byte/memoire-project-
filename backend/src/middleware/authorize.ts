import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { UserRole } from '../types';
import { AppError } from '../utils';

/**
 * Restricts route access to users holding one of the allowed roles.
 * Must be placed after `authenticate`.
 */
export function authorize(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError('You do not have permission to access this resource', 403));
      return;
    }

    next();
  };
}
