import type { AuthUser, ValidatedRequestData } from './api.types';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      validated?: ValidatedRequestData;
    }
  }
}

export {};
