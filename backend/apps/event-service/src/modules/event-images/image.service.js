import prisma from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { idempotencyService } from '../idempotency/idempotency.service.js';
import { eventRepository } from '../events/event.repository.js';
import { imageRepository } from './image.repository.js';

export const imageService = {
  async addImage({ organizerId, eventId, idempotencyKey, data }) {
    return idempotencyService.executeIdempotent({
      organizerId,
      operation: `POST:/api/v1/events/${eventId}/images`,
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

        const image = await imageRepository.create(tx, {
          eventId,
          imageUrl: data.imageUrl,
          imageType: data.imageType,
          displayOrder: data.displayOrder,
        });

        return {
          statusCode: 201,
          body: {
            success: true,
            message: 'Event image added successfully',
            data: image,
          },
        };
      },
    });
  },

  async listImages(eventId, organizerId = null) {
    const event = await eventRepository.findById(prisma, eventId);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }
    if (event.status !== 'PUBLISHED' && event.organizerId !== organizerId) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    return imageRepository.findByEvent(prisma, eventId);
  },

  async deleteImage(id, organizerId) {
    const existing = await imageRepository.findById(prisma, id);
    if (!existing) {
      throw new AppError('Event image not found', 404, 'IMAGE_NOT_FOUND');
    }
    if (existing.event.organizerId !== organizerId) {
      throw new AppError('You do not have permission to delete this image', 403, 'FORBIDDEN');
    }

    await imageRepository.delete(prisma, id);
  },
};
