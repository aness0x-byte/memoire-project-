import type { NextFunction, Request, Response } from 'express';
import { USER_ROLES } from '../types';
import { AppError, verifyAccessToken } from '../utils';

/**
 * Verifies the Bearer JWT access token in the `Authorization` header
 * and attaches the authenticated user to `req.user`.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Authentication token is missing or malformed', 401));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError('Authentication token is missing', 401));
    return;
  }

  try {
    const decoded = verifyAccessToken(token);

    if (!decoded.id || !decoded.email || !USER_ROLES.includes(decoded.role)) {
      next(new AppError('Invalid authentication token payload', 401));
      return;
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    next(error);
  }
}
