import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validation.middleware.js';
import { requireIdempotencyKey } from '../idempotency/idempotency.middleware.js';
import { eventController } from './event.controller.js';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from './event.validation.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  requireIdempotencyKey,
  validate({ body: createEventSchema }),
  eventController.createEvent
);

router.get('/', optionalAuth, validate({ query: listEventsQuerySchema }), eventController.listEvents);

router.get(
  '/:id',
  optionalAuth,
  validate({ params: eventIdParamSchema }),
  eventController.getEventById
);

router.patch(
  '/:id',
  requireAuth,
  validate({ params: eventIdParamSchema, body: updateEventSchema }),
  eventController.updateEvent
);

router.delete(
  '/:id',
  requireAuth,
  validate({ params: eventIdParamSchema }),
  eventController.deleteEvent
);

router.patch(
  '/:id/publish',
  requireAuth,
  validate({ params: eventIdParamSchema }),
  eventController.publishEvent
);

router.patch(
  '/:id/cancel',
  requireAuth,
  validate({ params: eventIdParamSchema }),
  eventController.cancelEvent
);

export default router;
