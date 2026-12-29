import prisma from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { buildEventDetailKey, buildEventListKey, eventCache } from '../../cache/event-cache.js';
import { idempotencyService } from '../idempotency/idempotency.service.js';
import { venueRepository } from '../venues/venue.repository.js';
import { eventRepository } from './event.repository.js';

export const eventService = {
  async createEvent({ organizerId, idempotencyKey, data }) {
    return idempotencyService.executeIdempotent({
      organizerId,
      operation: 'POST:/api/v1/events',
      idempotencyKey,
      payload: data,
      handler: async (tx) => {
        const venue = await venueRepository.findById(tx, data.venueId);
        if (!venue) {
          throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
        }
        if (venue.organizerId !== organizerId) {
          throw new AppError('You do not have permission to create events at this venue', 403, 'FORBIDDEN');
        }

        const event = await eventRepository.create(tx, {
          ...data,
          organizerId,
          status: 'DRAFT',
        });

        return {
          statusCode: 201,
          body: {
            success: true,
            message: 'Event created successfully',
            data: event,
          },
        };
      },
    });
  },

  async listEvents(query, organizerId = null) {
    const { page, limit, city, eventType, status, date, search, mine } = query;

    const where = {};

    if (mine) {
      if (!organizerId) {
        throw new AppError('Authentication required to view your events', 401, 'UNAUTHORIZED');
      }
      where.organizerId = organizerId;
      if (status) {
        where.status = status;
      }
    } else {
      where.status = 'PUBLISHED';
    }

    if (city) {
      where.venue = { city: { equals: city, mode: 'insensitive' } };
    }
    if (eventType) {
      where.eventType = { equals: eventType, mode: 'insensitive' };
    }
    if (search) {
      where.title = { contains: search, mode: 'insensitive' };
    }
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      where.startDateTime = { gte: startOfDay, lte: endOfDay };
    }

    const cacheKey = !mine ? buildEventListKey(query) : null;
    if (cacheKey) {
      const cached = await eventCache.get(cacheKey);
      if (cached) return cached;
    }

    const { items, total } = await eventRepository.findMany(prisma, { page, limit, where });
    const result = {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    if (cacheKey) {
      await eventCache.set(cacheKey, result);
    }

    return result;
  },

  async getEventById(id, organizerId = null) {
    const cacheKey = buildEventDetailKey(id);
    const cached = await eventCache.get(cacheKey);
    if (cached && cached.status === 'PUBLISHED') {
      return cached;
    }

    const event = await eventRepository.findById(prisma, id);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (event.status !== 'PUBLISHED' && event.organizerId !== organizerId) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (event.status === 'PUBLISHED') {
      await eventCache.set(cacheKey, event);
    }

    return event;
  },

  async updateEvent(id, organizerId, data) {
    return prisma.$transaction(async (tx) => {
      const existing = await eventRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
      }
      if (existing.organizerId !== organizerId) {
        throw new AppError('You do not have permission to modify this event', 403, 'FORBIDDEN');
      }
      if (existing.status === 'CANCELLED' || existing.status === 'COMPLETED') {
        throw new AppError(
          `Cannot modify an event with status ${existing.status}`,
          409,
          'INVALID_STATE_TRANSITION'
        );
      }

      if (data.venueId) {
        const venue = await venueRepository.findById(tx, data.venueId);
        if (!venue) {
          throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
        }
        if (venue.organizerId !== organizerId) {
          throw new AppError('You do not have permission to create events at this venue', 403, 'FORBIDDEN');
        }
      }

      const start = data.startDateTime ?? existing.startDateTime;
      const end = data.endDateTime ?? existing.endDateTime;
      if (end <= start) {
        throw new AppError('endDateTime must be after startDateTime', 400, 'INVALID_DATE_RANGE');
      }

      return eventRepository.update(tx, id, data);
    });
  },

  async deleteEvent(id, organizerId) {
    return prisma.$transaction(async (tx) => {
      const existing = await eventRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
      }
      if (existing.organizerId !== organizerId) {
        throw new AppError('You do not have permission to delete this event', 403, 'FORBIDDEN');
      }
      if (existing.status !== 'DRAFT') {
        throw new AppError(
          'Only DRAFT events can be permanently deleted',
          409,
          'INVALID_STATE_TRANSITION'
        );
      }

      await eventRepository.delete(tx, id);
    });
  },

  async publishEvent(id, organizerId) {
    return prisma.$transaction(async (tx) => {
      const existing = await eventRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
      }
      if (existing.organizerId !== organizerId) {
        throw new AppError('You do not have permission to publish this event', 403, 'FORBIDDEN');
      }
      if (existing.status !== 'DRAFT') {
        throw new AppError(
          `Cannot publish event with status ${existing.status}`,
          409,
          'INVALID_STATE_TRANSITION'
        );
      }
      if (!existing.venue) {
        throw new AppError('Event must reference a valid venue', 400, 'INVALID_EVENT_DATA');
      }
      if (existing.endDateTime <= existing.startDateTime) {
        throw new AppError('Event endDateTime must be after startDateTime', 400, 'INVALID_DATE_RANGE');
      }

      const activeCategories = existing.ticketCategories.filter(
        (c) => !c.isArchived && c.totalQuantity > 0 && c.saleEndDate > c.saleStartDate
      );
      if (activeCategories.length === 0) {
        throw new AppError(
          'Event must have at least one valid active ticket category before publishing',
          400,
          'MISSING_TICKET_CATEGORIES'
        );
      }

      const updated = await eventRepository.updateStatusConditional(tx, id, 'DRAFT', 'PUBLISHED');
      if (updated.count === 0) {
        throw new AppError('Event status changed concurrently, please retry', 409, 'CONCURRENT_MODIFICATION');
      }

      return eventRepository.findById(tx, id);
    });
  },

  async cancelEvent(id, organizerId) {
    return prisma.$transaction(async (tx) => {
      const existing = await eventRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
      }
      if (existing.organizerId !== organizerId) {
        throw new AppError('You do not have permission to cancel this event', 403, 'FORBIDDEN');
      }
      if (existing.status !== 'DRAFT' && existing.status !== 'PUBLISHED') {
        throw new AppError(
          `Cannot cancel event with status ${existing.status}`,
          409,
          'INVALID_STATE_TRANSITION'
        );
      }

      const updated = await eventRepository.updateStatusConditional(
        tx,
        id,
        existing.status,
        'CANCELLED'
      );
      if (updated.count === 0) {
        throw new AppError('Event status changed concurrently, please retry', 409, 'CONCURRENT_MODIFICATION');
      }

      return eventRepository.findById(tx, id);
    });
  },
};
