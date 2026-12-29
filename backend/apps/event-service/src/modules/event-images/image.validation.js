import { z } from 'zod';

export const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

export const imageIdParamSchema = z.object({
  id: z.string().uuid('Invalid image ID'),
});

export const createImageSchema = z.object({
  imageUrl: z.string().trim().url('Invalid image URL').max(2048),
  imageType: z.enum(['POSTER', 'BANNER', 'GALLERY']).default('GALLERY'),
  displayOrder: z.number().int().min(0).default(0),
});
