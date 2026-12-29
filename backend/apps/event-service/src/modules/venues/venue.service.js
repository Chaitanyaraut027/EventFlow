import prisma from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { idempotencyService } from '../idempotency/idempotency.service.js';
import { venueRepository } from './venue.repository.js';

export const venueService = {
  async createVenue({ organizerId, idempotencyKey, data }) {
    return idempotencyService.executeIdempotent({
      organizerId,
      operation: 'POST:/api/v1/venues',
      idempotencyKey,
      payload: data,
      handler: async (tx) => {
        const venue = await venueRepository.create(tx, { ...data, organizerId });
        return {
          statusCode: 201,
          body: {
            success: true,
            message: 'Venue created successfully',
            data: venue,
          },
        };
      },
    });
  },

  async listVenues({ page, limit, city }) {
    const { items, total } = await venueRepository.findMany(prisma, { page, limit, city });
    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getVenueById(id) {
    const venue = await venueRepository.findById(prisma, id);
    if (!venue) {
      throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
    }
    return venue;
  },

  async updateVenue(id, organizerId, data) {
    return prisma.$transaction(async (tx) => {
      const existing = await venueRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
      }
      if (existing.organizerId !== organizerId) {
        throw new AppError('You do not have permission to modify this venue', 403, 'FORBIDDEN');
      }

      if (data.capacity !== undefined) {
        const activeSeats = await venueRepository.countActiveSeats(tx, id);
        if (data.capacity < activeSeats) {
          throw new AppError(
            `Venue capacity (${data.capacity}) cannot be less than active configured seats (${activeSeats})`,
            409,
            'CAPACITY_BELOW_ACTIVE_SEATS'
          );
        }
      }

      return venueRepository.update(tx, id, data);
    });
  },

  async deleteVenue(id, organizerId) {
    const existing = await venueRepository.findById(prisma, id);
    if (!existing) {
      throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
    }
    if (existing.organizerId !== organizerId) {
      throw new AppError('You do not have permission to delete this venue', 403, 'FORBIDDEN');
    }

    const eventCount = await venueRepository.countEvents(prisma, id);
    if (eventCount > 0) {
      throw new AppError(
        'Cannot delete venue while events reference it',
        409,
        'VENUE_IN_USE'
      );
    }

    await venueRepository.delete(prisma, id);
  },
};
