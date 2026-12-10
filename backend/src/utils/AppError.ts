/**
 * Operational application error carrying an HTTP status code and optional payload.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly data: unknown;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, data: unknown = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.data = data;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}
