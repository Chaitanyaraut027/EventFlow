import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { startExpirationWorker, stopExpirationWorker } from './modules/expiration/expiration.worker.js';
import { startOutboxPublisher, stopOutboxPublisher } from './modules/outbox/outbox.publisher.js';
import { disconnectProducer } from './kafka/producer.js';
import { logger } from './utils/logger.js';

const server = app.listen(env.PORT, async () => {
  try {
    await connectDatabase();
    startExpirationWorker();
    startOutboxPublisher();
    logger.info('Booking Service started', { port: env.PORT, env: env.NODE_ENV });
  } catch (err) {
    logger.error('Failed to connect to database on startup', { error: err.message });
  }
});

async function shutdown(signal) {
  logger.info('Shutting down gracefully', { signal });
  stopExpirationWorker();
  stopOutboxPublisher();
  server.close(async () => {
    await disconnectProducer();
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
