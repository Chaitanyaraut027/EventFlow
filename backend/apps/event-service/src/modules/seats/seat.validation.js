import { z } from 'zod';

export const venueIdParamSchema = z.object({
  venueId: z.string().uuid('Invalid venue ID'),
});

export const seatIdParamSchema = z.object({
  id: z.string().uuid('Invalid seat ID'),
});

const singleSeatInput = z.object({
  seatNumber: z.string().trim().min(1, 'Seat number is required').max(50),
  rowLabel: z.string().trim().min(1).max(50).optional(),
  section: z.string().trim().min(1).max(100).optional(),
  isActive: z.boolean().default(true),
});

export const createSeatsSchema = z.union([
  singleSeatInput,
  z.object({
    seats: z.array(singleSeatInput).min(1, 'At least one seat is required').max(500),
  }),
]);

export const updateSeatSchema = z
  .object({
    seatNumber: z.string().trim().min(1).max(50).optional(),
    rowLabel: z.string().trim().min(1).max(50).nullable().optional(),
    section: z.string().trim().min(1).max(100).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listSeatsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(200).default(50),
  section: z.string().trim().min(1).optional(),
  rowLabel: z.string().trim().min(1).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});
