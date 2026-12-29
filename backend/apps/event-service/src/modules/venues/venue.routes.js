import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validation.middleware.js';
import { requireIdempotencyKey } from '../idempotency/idempotency.middleware.js';
import { venueController } from './venue.controller.js';
import {
  createVenueSchema,
  listVenuesQuerySchema,
  updateVenueSchema,
  venueIdParamSchema,
} from './venue.validation.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  requireIdempotencyKey,
  validate({ body: createVenueSchema }),
  venueController.createVenue
);

router.get('/', validate({ query: listVenuesQuerySchema }), venueController.listVenues);

router.get('/:id', validate({ params: venueIdParamSchema }), venueController.getVenueById);

router.patch(
  '/:id',
  requireAuth,
  validate({ params: venueIdParamSchema, body: updateVenueSchema }),
  venueController.updateVenue
);

router.delete(
  '/:id',
  requireAuth,
  validate({ params: venueIdParamSchema }),
  venueController.deleteVenue
);

export default router;
