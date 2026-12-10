import type { Response } from 'express';
import type { ApiResponse } from '../types';

/**
 * Sends a standardized success JSON response `{ success: true, data, message }`.
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = 200
): Response<ApiResponse<T>> {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
  });
}

/**
 * Sends a standardized error JSON response `{ success: false, data, message }`.
 */
export function sendError<T = null>(
  res: Response,
  message = 'Internal Server Error',
  statusCode = 500,
  data: T = null as T
): Response<ApiResponse<T>> {
  return res.status(statusCode).json({
    success: false,
    data,
    message,
  });
}
