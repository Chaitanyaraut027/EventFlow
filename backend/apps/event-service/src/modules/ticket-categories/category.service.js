import { Prisma } from '@prisma/client';
import prisma from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { idempotencyService } from '../idempotency/idempotency.service.js';
import { eventRepository } from '../events/event.repository.js';
import { categoryRepository } from './category.repository.js';

export const categoryService = {
  async createCategory({ organizerId, eventId, idempotencyKey, data }) {
    return idempotencyService.executeIdempotent({
      organizerId,
      operation: `POST:/api/v1/events/${eventId}/categories`,
      idempotencyKey,
      payload: data,
      handler: async (tx) => {
        const event = await eventRepository.findById(tx, eventId);
        if (!event) {
          throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
        }
        if (event.organizerId !== organizerId) {
          throw new AppError('You do not have permission to manage this event', 403, 'FORBIDDEN');
        }

        const category = await categoryRepository.create(tx, {
          eventId,
          name: data.name,
          description: data.description ?? null,
          price: new Prisma.Decimal(data.price),
          totalQuantity: data.totalQuantity,
          saleStartDate: data.saleStartDate,
          saleEndDate: data.saleEndDate,
        });

        return {
          statusCode: 201,
          body: {
            success: true,
            message: 'Ticket category created successfully',
            data: category,
          },
        };
      },
    });
  },

  async listCategories(eventId, organizerId = null) {
    const event = await eventRepository.findById(prisma, eventId);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }
    if (event.status !== 'PUBLISHED' && event.organizerId !== organizerId) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    return categoryRepository.findByEvent(prisma, eventId);
  },

  async updateCategory(id, organizerId, data) {
    return prisma.$transaction(async (tx) => {
      const existing = await categoryRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Ticket category not found', 404, 'CATEGORY_NOT_FOUND');
      }
      if (existing.event.organizerId !== organizerId) {
        throw new AppError('You do not have permission to modify this category', 403, 'FORBIDDEN');
      }

      const saleStart = data.saleStartDate ?? existing.saleStartDate;
      const saleEnd = data.saleEndDate ?? existing.saleEndDate;
      if (saleEnd <= saleStart) {
        throw new AppError('saleEndDate must be after saleStartDate', 400, 'INVALID_DATE_RANGE');
      }

      const updateData = { ...data };
      if (data.price !== undefined) {
        updateData.price = new Prisma.Decimal(data.price);
      }

      return categoryRepository.update(tx, id, updateData);
    });
  },

  async deleteCategory(id, organizerId) {
    return prisma.$transaction(async (tx) => {
      const existing = await categoryRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Ticket category not found', 404, 'CATEGORY_NOT_FOUND');
      }
      if (existing.event.organizerId !== organizerId) {
        throw new AppError('You do not have permission to delete this category', 403, 'FORBIDDEN');
      }

      if (existing.event.status === 'DRAFT') {
        await categoryRepository.delete(tx, id);
        return { archived: false };
      }

      await categoryRepository.archive(tx, id);
      return { archived: true };
    });
  },
};
