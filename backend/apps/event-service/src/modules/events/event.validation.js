import { z } from 'zod';

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID'),
});

export const createEventSchema = z
  .object({
    venueId: z.string().uuid('Invalid venue ID'),
    title: z.string().trim().min(1, 'Event title is required').max(255),
    description: z.string().trim().optional(),
    eventType: z.string().trim().min(1, 'Event type is required').max(100),
    startDateTime: z.coerce.date(),
    endDateTime: z.coerce.date(),
  })
  .refine((data) => data.endDateTime > data.startDateTime, {
    message: 'endDateTime must be after startDateTime',
    path: ['endDateTime'],
  });

export const updateEventSchema = z
  .object({
    venueId: z.string().uuid('Invalid venue ID').optional(),
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().nullable().optional(),
    eventType: z.string().trim().min(1).max(100).optional(),
    startDateTime: z.coerce.date().optional(),
    endDateTime: z.coerce.date().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  city: z.string().trim().min(1).optional(),
  eventType: z.string().trim().min(1).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED']).optional(),
  date: z.coerce.date().optional(),
  search: z.string().trim().min(1).optional(),
  mine: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});
