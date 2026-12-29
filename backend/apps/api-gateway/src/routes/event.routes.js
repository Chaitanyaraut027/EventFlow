import { Router } from 'express';
import { env } from '../config/env.js';
import { authenticateJwt, optionalJwt } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/authorization.middleware.js';
import { createServiceProxy } from '../proxy/service-proxy.js';

const router = Router();
const eventProxy = createServiceProxy(env.EVENT_SERVICE_URL);

// Public / optional-auth event & venue discovery routes
router.get('/events', optionalJwt, eventProxy);
router.get('/events/:id', optionalJwt, eventProxy);
router.get('/events/:eventId/categories', optionalJwt, eventProxy);
router.get('/events/:eventId/images', optionalJwt, eventProxy);
router.get('/venues', eventProxy);
router.get('/venues/:id', eventProxy);
router.get('/venues/:venueId/seats', eventProxy);

// Organizer-protected event, venue, seat, category & image mutations
router.post('/venues', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.patch('/venues/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.delete('/venues/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);

router.post('/venues/:venueId/seats', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.patch('/seats/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.delete('/seats/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);

router.post('/events', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.patch('/events/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.delete('/events/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.patch('/events/:id/publish', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.patch('/events/:id/cancel', authenticateJwt, requireRole('ORGANIZER'), eventProxy);

router.post('/events/:eventId/categories', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.patch('/categories/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.delete('/categories/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);

router.post('/events/:eventId/images', authenticateJwt, requireRole('ORGANIZER'), eventProxy);
router.delete('/images/:id', authenticateJwt, requireRole('ORGANIZER'), eventProxy);

export default router;
