import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { requestIdMiddleware } from './middleware/request-id.middleware.js';
import { stripUntrustedHeaders } from './middleware/auth.middleware.js';
import { createRateLimiter } from './middleware/rate-limit.middleware.js';
import { metricsHandler, metricsMiddleware } from './observability/metrics.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import eventRoutes from './routes/event.routes.js';
import bookingRoutes from './routes/booking.routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: env.BODY_LIMIT }));
app.use(requestIdMiddleware);
app.use(stripUntrustedHeaders);
app.use(metricsMiddleware);

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info({
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
    });
  });
  next();
});

app.get('/metrics', metricsHandler);

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
  });
});

app.get('/ready', async (_req, res) => {
  const checkService = async (url) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    try {
      const r = await fetch(`${url}/health`, { signal: controller.signal });
      return r.ok ? 'up' : 'down';
    } catch {
      return 'down';
    } finally {
      clearTimeout(timeout);
    }
  };

  const [eventService, bookingService] = await Promise.all([
    checkService(env.EVENT_SERVICE_URL),
    checkService(env.BOOKING_SERVICE_URL),
  ]);

  const allUp = eventService === 'up' && bookingService === 'up';
  return res.status(allUp ? 200 : 503).json({
    status: allUp ? 'ready' : 'degraded',
    service: 'api-gateway',
    dependencies: {
      eventService,
      bookingService,
    },
    timestamp: new Date().toISOString(),
  });
});

// Mount bookingRoutes first so /events/:eventId/availability matches before /events/:id
app.use('/api/v1', createRateLimiter());
app.use('/api/v1', bookingRoutes);
app.use('/api/v1', eventRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
