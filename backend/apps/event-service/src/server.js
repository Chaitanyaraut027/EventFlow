import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { disconnectRedis } from './cache/redis.js';
import { startKafkaConsumer, stopKafkaConsumer } from './kafka/consumer.js';

const server = app.listen(env.PORT, async () => {
  try {
    await connectDatabase();
    await startKafkaConsumer();
    console.log(`Event Service listening on port ${env.PORT} (${env.NODE_ENV})`);
  } catch (err) {
    console.error('Failed to connect to database on startup:', err.message);
  }
});

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await stopKafkaConsumer();
    await disconnectRedis();
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
