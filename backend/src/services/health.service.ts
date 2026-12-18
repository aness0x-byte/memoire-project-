import { env } from '../config';

export interface HealthStatus {
  status: 'ok';
  uptime: number;
  timestamp: string;
  environment: string;
  version: string;
}

/**
 * Collects runtime health diagnostics for the API server.
 */
export function getHealthStatus(): HealthStatus {
  return {
    status: 'ok',
    uptime: Number(process.uptime().toFixed(2)),
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
    version: env.API_VERSION,
  };
}
