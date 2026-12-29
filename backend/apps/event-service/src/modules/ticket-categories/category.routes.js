import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validation.middleware.js';
import { requireIdempotencyKey } from '../idempotency/idempotency.middleware.js';
import { categoryController } from './category.controller.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  eventIdParamSchema,
  updateCategorySchema,
} from './category.validation.js';

const router = Router();

router.post(
  '/events/:eventId/categories',
  requireAuth,
  requireIdempotencyKey,
  validate({ params: eventIdParamSchema, body: createCategorySchema }),
  categoryController.createCategory
);

router.get(
  '/events/:eventId/categories',
  optionalAuth,
  validate({ params: eventIdParamSchema }),
  categoryController.listCategories
);

router.patch(
  '/categories/:id',
  requireAuth,
  validate({ params: categoryIdParamSchema, body: updateCategorySchema }),
  categoryController.updateCategory
);

router.delete(
  '/categories/:id',
  requireAuth,
  validate({ params: categoryIdParamSchema }),
  categoryController.deleteCategory
);

export default router;
