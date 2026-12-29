import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { checkDatabaseHealth } from './config/database.js';
import { requestIdMiddleware } from './middleware/request-id.middleware.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import bookingRoutes from './modules/bookings/booking.routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: env.BODY_LIMIT }));
app.use(requestIdMiddleware);

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'booking-service',
    timestamp: new Date().toISOString(),
  });
});

app.get('/ready', async (req, res, next) => {
  try {
    await checkDatabaseHealth();
    res.status(200).json({
      status: 'ready',
      service: 'booking-service',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/v1', bookingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
