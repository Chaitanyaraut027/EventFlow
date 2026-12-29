import { z } from 'zod';

export const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

export const categoryIdParamSchema = z.object({
  id: z.string().uuid('Invalid category ID'),
});

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(1, 'Category name is required').max(100),
    description: z.string().trim().optional(),
    price: z.union([z.number(), z.string()]).transform((val, ctx) => {
      const num = Number(val);
      if (Number.isNaN(num) || num < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Price must be a non-negative number',
        });
        return z.NEVER;
      }
      return String(val);
    }),
    totalQuantity: z.number().int().positive('Quantity must be a positive integer'),
    saleStartDate: z.coerce.date(),
    saleEndDate: z.coerce.date(),
  })
  .refine((data) => data.saleEndDate > data.saleStartDate, {
    message: 'saleEndDate must be after saleStartDate',
    path: ['saleEndDate'],
  });

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().nullable().optional(),
    price: z
      .union([z.number(), z.string()])
      .transform((val, ctx) => {
        const num = Number(val);
        if (Number.isNaN(num) || num < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Price must be a non-negative number',
          });
          return z.NEVER;
        }
        return String(val);
      })
      .optional(),
    totalQuantity: z.number().int().positive('Quantity must be a positive integer').optional(),
    saleStartDate: z.coerce.date().optional(),
    saleEndDate: z.coerce.date().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });
