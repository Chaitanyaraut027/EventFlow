import { z } from 'zod';

export const venueIdParamSchema = z.object({
  id: z.string().uuid('Invalid venue ID'),
});

export const createVenueSchema = z.object({
  name: z.string().trim().min(1, 'Venue name is required').max(255),
  address: z.string().trim().min(1, 'Venue address is required').max(500),
  city: z.string().trim().min(1, 'City is required').max(100),
  state: z.string().trim().min(1, 'State is required').max(100),
  country: z.string().trim().min(1, 'Country is required').max(100),
  capacity: z.number().int().positive('Capacity must be a positive integer'),
});

export const updateVenueSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    address: z.string().trim().min(1).max(500).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    state: z.string().trim().min(1).max(100).optional(),
    country: z.string().trim().min(1).max(100).optional(),
    capacity: z.number().int().positive('Capacity must be a positive integer').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listVenuesQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  city: z.string().trim().min(1).optional(),
});
