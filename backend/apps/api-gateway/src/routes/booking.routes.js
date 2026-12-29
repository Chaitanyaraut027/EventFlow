import { Router } from 'express';
import { env } from '../config/env.js';
import { authenticateJwt } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/authorization.middleware.js';
import { createServiceProxy } from '../proxy/service-proxy.js';

const router = Router();
const bookingProxy = createServiceProxy(env.BOOKING_SERVICE_URL);

// Public seat availability
router.get('/events/:eventId/availability', bookingProxy);

// Customer-protected booking routes
router.post('/bookings/hold', authenticateJwt, requireRole('CUSTOMER'), bookingProxy);
router.get('/bookings/my', authenticateJwt, requireRole('CUSTOMER'), bookingProxy);
router.get('/bookings/:id', authenticateJwt, requireRole('CUSTOMER'), bookingProxy);
router.post('/bookings/:id/confirm', authenticateJwt, requireRole('CUSTOMER'), bookingProxy);
router.post('/bookings/:id/cancel', authenticateJwt, requireRole('CUSTOMER'), bookingProxy);

export default router;
