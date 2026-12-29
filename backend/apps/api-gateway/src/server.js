import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { disconnectRedis } from './config/redis.js';
import { initSocketServer } from './websocket/socket.server.js';

const server = app.listen(env.PORT, () => {
  initSocketServer(server);
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'API Gateway listening');
});

function shutdown(signal) {
  logger.info({ signal }, 'Shutting down API Gateway gracefully');
  server.close(async () => {
    await disconnectRedis();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
