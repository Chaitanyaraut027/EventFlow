import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID'),
});

export const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

export const holdBookingSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
  seatIds: z
    .array(z.string().uuid('Invalid seat ID'))
    .min(1, 'At least one seat must be selected')
    .max(20, 'Cannot hold more than 20 seats in one booking')
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'Duplicate seatIds are not allowed',
    }),
});

export const listMyBookingsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
