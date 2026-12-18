import app from './app';
import { env } from './config';

const server = app.listen(env.PORT, () => {
  console.log(
    `[Memoire API] Running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`
  );
});

function shutdown(signal: string): void {
  console.log(`[Memoire API] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
