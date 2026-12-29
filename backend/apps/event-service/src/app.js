import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { checkDatabaseHealth } from './config/database.js';
import venueRoutes from './modules/venues/venue.routes.js';
import seatRoutes from './modules/seats/seat.routes.js';
import eventRoutes from './modules/events/event.routes.js';
import categoryRoutes from './modules/ticket-categories/category.routes.js';
import imageRoutes from './modules/event-images/image.routes.js';
import { notFoundHandler } from './middleware/notFound.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: env.BODY_LIMIT }));

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'event-service',
    timestamp: new Date().toISOString(),
  });
});

app.get('/ready', async (req, res, next) => {
  try {
    await checkDatabaseHealth();
    res.status(200).json({
      status: 'ready',
      service: 'event-service',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/v1/venues', venueRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1', seatRoutes);
app.use('/api/v1', categoryRoutes);
app.use('/api/v1', imageRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
