import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validation.middleware.js';
import { requireIdempotencyKey } from '../idempotency/idempotency.middleware.js';
import { seatController } from './seat.controller.js';
import {
  createSeatsSchema,
  listSeatsQuerySchema,
  seatIdParamSchema,
  updateSeatSchema,
  venueIdParamSchema,
} from './seat.validation.js';

const router = Router();

router.post(
  '/venues/:venueId/seats',
  requireAuth,
  requireIdempotencyKey,
  validate({ params: venueIdParamSchema, body: createSeatsSchema }),
  seatController.createSeats
);

router.get(
  '/venues/:venueId/seats',
  validate({ params: venueIdParamSchema, query: listSeatsQuerySchema }),
  seatController.listSeats
);

router.patch(
  '/seats/:id',
  requireAuth,
  validate({ params: seatIdParamSchema, body: updateSeatSchema }),
  seatController.updateSeat
);

router.delete(
  '/seats/:id',
  requireAuth,
  validate({ params: seatIdParamSchema }),
  seatController.deleteSeat
);

export default router;
