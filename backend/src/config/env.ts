import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    API_VERSION: z.string().min(1).default('1.0.0'),
    CORS_ORIGIN: z.string().default('*'),
    JWT_SECRET: z.string().min(16).optional(),
    JWT_EXPIRES_IN: z.string().min(1).default('1d'),
    JWT_REFRESH_SECRET: z.string().min(16).optional(),
    JWT_REFRESH_EXPIRES_IN: z.string().min(1).default('7d'),
    BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (!data.JWT_SECRET) {
        ctx.addIssue({
          code: 'custom',
          path: ['JWT_SECRET'],
          message: 'JWT_SECRET is required in production',
        });
      }
      if (!data.JWT_REFRESH_SECRET) {
        ctx.addIssue({
          code: 'custom',
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET is required in production',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

const raw = parsed.data;

/**
 * Validated runtime environment configuration loaded from `.env` and `process.env`.
 */
export const env = {
  NODE_ENV: raw.NODE_ENV,
  PORT: raw.PORT,
  API_VERSION: raw.API_VERSION,
  CORS_ORIGIN: raw.CORS_ORIGIN,
  JWT_SECRET: raw.JWT_SECRET ?? 'dev-jwt-secret-change-in-production',
  JWT_EXPIRES_IN: raw.JWT_EXPIRES_IN,
  JWT_REFRESH_SECRET: raw.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-in-production',
  JWT_REFRESH_EXPIRES_IN: raw.JWT_REFRESH_EXPIRES_IN,
  BCRYPT_SALT_ROUNDS: raw.BCRYPT_SALT_ROUNDS,
  isProduction: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
  isDevelopment: raw.NODE_ENV === 'development',
} as const;

/**
 * Parses `CORS_ORIGIN` into `*` or an array of allowed origin strings.
 */
export function getCorsOrigins(): string | string[] {
  if (env.CORS_ORIGIN.trim() === '*') {
    return '*';
  }
  return env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}
