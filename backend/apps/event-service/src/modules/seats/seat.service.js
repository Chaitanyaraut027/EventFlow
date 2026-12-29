import prisma from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { idempotencyService } from '../idempotency/idempotency.service.js';
import { venueRepository } from '../venues/venue.repository.js';
import { seatRepository } from './seat.repository.js';

export const seatService = {
  async createSeats({ organizerId, venueId, idempotencyKey, payload }) {
    const seatsInput = Array.isArray(payload.seats) ? payload.seats : [payload];

    return idempotencyService.executeIdempotent({
      organizerId,
      operation: `POST:/api/v1/venues/${venueId}/seats`,
      idempotencyKey,
      payload,
      handler: async (tx) => {
        const venue = await venueRepository.findById(tx, venueId);
        if (!venue) {
          throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
        }
        if (venue.organizerId !== organizerId) {
          throw new AppError('You do not have permission to manage seats for this venue', 403, 'FORBIDDEN');
        }

        const seatNumbers = seatsInput.map((s) => s.seatNumber);
        if (new Set(seatNumbers).size !== seatNumbers.length) {
          throw new AppError('Duplicate seat numbers in request', 400, 'DUPLICATE_SEAT_IN_REQUEST');
        }

        const newActiveCount = seatsInput.filter((s) => s.isActive !== false).length;
        const currentActiveCount = await seatRepository.countActiveByVenue(tx, venueId);
        if (currentActiveCount + newActiveCount > venue.capacity) {
          throw new AppError(
            `Adding ${newActiveCount} active seats exceeds venue capacity (${venue.capacity})`,
            409,
            'CAPACITY_EXCEEDED'
          );
        }

        const seatsToCreate = seatsInput.map((s) => ({
          venueId,
          seatNumber: s.seatNumber,
          rowLabel: s.rowLabel ?? null,
          section: s.section ?? null,
          isActive: s.isActive ?? true,
        }));

        const created = await seatRepository.createMany(tx, seatsToCreate);
        const data = Array.isArray(payload.seats) ? created : created[0];

        return {
          statusCode: 201,
          body: {
            success: true,
            message: 'Seats created successfully',
            data,
          },
        };
      },
    });
  },

  async listSeats(venueId, query) {
    const venue = await venueRepository.findById(prisma, venueId);
    if (!venue) {
      throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
    }

    const { items, total } = await seatRepository.findByVenue(prisma, venueId, query);
    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async updateSeat(id, organizerId, data) {
    return prisma.$transaction(async (tx) => {
      const seat = await seatRepository.findById(tx, id);
      if (!seat) {
        throw new AppError('Seat not found', 404, 'SEAT_NOT_FOUND');
      }
      if (seat.venue.organizerId !== organizerId) {
        throw new AppError('You do not have permission to modify this seat', 403, 'FORBIDDEN');
      }

      const isDeactivating = data.isActive === false && seat.isActive === true;
      const isRenaming = data.seatNumber !== undefined && data.seatNumber !== seat.seatNumber;

      if (isDeactivating || isRenaming) {
        const activeEvents = await seatRepository.hasActivePublishedEvents(tx, seat.venueId);
        if (activeEvents > 0) {
          throw new AppError(
            'Cannot modify seat layout while venue has active or upcoming published events',
            409,
            'SEAT_LAYOUT_LOCKED'
          );
        }
      }

      if (data.isActive === true && seat.isActive === false) {
        const currentActive = await seatRepository.countActiveByVenue(tx, seat.venueId);
        if (currentActive + 1 > seat.venue.capacity) {
          throw new AppError(
            `Activating seat exceeds venue capacity (${seat.venue.capacity})`,
            409,
            'CAPACITY_EXCEEDED'
          );
        }
      }

      return seatRepository.update(tx, id, data);
    });
  },

  async deleteSeat(id, organizerId) {
    return prisma.$transaction(async (tx) => {
      const seat = await seatRepository.findById(tx, id);
      if (!seat) {
        throw new AppError('Seat not found', 404, 'SEAT_NOT_FOUND');
      }
      if (seat.venue.organizerId !== organizerId) {
        throw new AppError('You do not have permission to delete this seat', 403, 'FORBIDDEN');
      }

      const activeEvents = await seatRepository.hasActivePublishedEvents(tx, seat.venueId);
      if (activeEvents > 0) {
        throw new AppError(
          'Cannot delete seat while venue has active or upcoming published events',
          409,
          'SEAT_LAYOUT_LOCKED'
        );
      }

      await seatRepository.delete(tx, id);
    });
  },
};
