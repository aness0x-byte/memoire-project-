import type { Request, Response } from 'express';
import { getHealthStatus } from '../services';
import { asyncHandler, sendSuccess } from '../utils';

/**
 * Handles `GET /api/health` and returns server health diagnostics.
 */
export const getHealth = asyncHandler(async (_req: Request, res: Response) => {
  const health = getHealthStatus();
  sendSuccess(res, health, 'Server is healthy');
});
