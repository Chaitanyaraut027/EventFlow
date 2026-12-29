import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validation.middleware.js';
import { requireIdempotencyKey } from '../idempotency/idempotency.middleware.js';
import { imageController } from './image.controller.js';
import {
  createImageSchema,
  eventIdParamSchema,
  imageIdParamSchema,
} from './image.validation.js';

const router = Router();

router.post(
  '/events/:eventId/images',
  requireAuth,
  requireIdempotencyKey,
  validate({ params: eventIdParamSchema, body: createImageSchema }),
  imageController.addImage
);

router.get(
  '/events/:eventId/images',
  optionalAuth,
  validate({ params: eventIdParamSchema }),
  imageController.listImages
);

router.delete(
  '/images/:id',
  requireAuth,
  validate({ params: imageIdParamSchema }),
  imageController.deleteImage
);

export default router;
