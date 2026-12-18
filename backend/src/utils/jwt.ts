import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config';
import type { AuthUser } from '../types';

export interface JwtTokenPayload extends AuthUser {
  iat?: number;
  exp?: number;
}

/**
 * Signs a short-lived JWT access token for an authenticated user.
 */
export function signAccessToken(payload: AuthUser): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

/**
 * Signs a longer-lived JWT refresh token for renewing access tokens.
 */
export function signRefreshToken(payload: AuthUser): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

/**
 * Verifies a JWT access token and returns its decoded user payload.
 */
export function verifyAccessToken(token: string): JwtTokenPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtTokenPayload;
}

/**
 * Verifies a JWT refresh token and returns its decoded user payload.
 */
export function verifyRefreshToken(token: string): JwtTokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtTokenPayload;
}
