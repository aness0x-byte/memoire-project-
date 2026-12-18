import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, getCorsOrigins } from './config';
import { errorHandler, notFoundHandler } from './middleware';
import apiRouter from './routes';

/**
 * Creates and configures the Express application instance.
 */
export function createApp(): Express {
  const app = express();

  // Security headers and cross-origin configuration
  app.use(helmet());
  app.use(
    cors({
      origin: getCorsOrigins(),
      credentials: true,
    })
  );

  // HTTP request logging (disabled during automated tests)
  if (!env.isTest) {
    app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  }

  // Body parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // API routes
  app.use('/api', apiRouter);

  // 404 & global error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
