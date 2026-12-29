import prisma from '../../config/database.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { eventServiceClient } from '../../integrations/event-service.client.js';
import { bookingSeatRepository } from '../booking-seats/booking-seat.repository.js';
import { idempotencyService } from '../idempotency/idempotency.service.js';
import { outboxService } from '../outbox/outbox.service.js';
import { bookingRepository } from './booking.repository.js';

export const bookingService = {
  async holdSeats({ customerId, idempotencyKey, eventId, seatIds, requestId }) {
    // Validate event and seats via Event Service BEFORE opening DB transaction
    await eventServiceClient.validateEventAndSeats({ eventId, seatIds, requestId });

    return idempotencyService.executeIdempotent({
      customerId,
      operation: 'POST:/api/v1/bookings/hold',
      idempotencyKey,
      payload: { eventId, seatIds },
      handler: async (tx) => {
        const expiresAt = new Date(Date.now() + env.HOLD_TTL_SECONDS * 1000);

        const booking = await bookingRepository.create(tx, {
          customerId,
          eventId,
          status: 'HELD',
          expiresAt,
        });

        const seatsData = seatIds.map((seatId) => ({
          bookingId: booking.id,
          eventId,
          seatId,
          status: 'HELD',
          expiresAt,
        }));

        const seats = await bookingSeatRepository.createMany(tx, seatsData);

        await outboxService.recordEvent(tx, {
          aggregateId: booking.id,
          eventType: 'booking.held',
          payload: {
            bookingId: booking.id,
            customerId,
            eventId,
            seatIds,
            expiresAt: expiresAt.toISOString(),
          },
        });

        return {
          statusCode: 201,
          body: {
            success: true,
            message: 'Seats held successfully',
            data: {
              ...booking,
              seats,
            },
          },
        };
      },
    });
  },

  async confirmBooking(id, customerId) {
    return prisma.$transaction(async (tx) => {
      const existing = await bookingRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
      }
      if (existing.customerId !== customerId) {
        throw new AppError('You do not have permission to confirm this booking', 403, 'FORBIDDEN');
      }
      if (existing.status !== 'HELD') {
        throw new AppError(
          `Cannot confirm booking with status ${existing.status}`,
          409,
          'INVALID_STATE_TRANSITION'
        );
      }

      const now = new Date();
      if (existing.expiresAt <= now) {
        throw new AppError('Booking hold has expired', 409, 'BOOKING_EXPIRED');
      }

      const updated = await bookingRepository.confirmConditional(tx, id, now);
      if (updated.count === 0) {
        throw new AppError(
          'Booking could not be confirmed due to concurrent expiration or modification',
          409,
          'CONCURRENT_MODIFICATION'
        );
      }

      await bookingSeatRepository.updateStatusByBooking(tx, id, 'CONFIRMED', null);

      await outboxService.recordEvent(tx, {
        aggregateId: id,
        eventType: 'booking.confirmed',
        payload: {
          bookingId: id,
          customerId,
          eventId: existing.eventId,
          seatIds: existing.seats.map((s) => s.seatId),
          confirmedAt: now.toISOString(),
        },
      });

      return bookingRepository.findById(tx, id);
    });
  },

  async cancelBooking(id, customerId) {
    return prisma.$transaction(async (tx) => {
      const existing = await bookingRepository.findById(tx, id);
      if (!existing) {
        throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
      }
      if (existing.customerId !== customerId) {
        throw new AppError('You do not have permission to cancel this booking', 403, 'FORBIDDEN');
      }
      if (existing.status !== 'HELD' && existing.status !== 'CONFIRMED') {
        throw new AppError(
          `Cannot cancel booking with status ${existing.status}`,
          409,
          'INVALID_STATE_TRANSITION'
        );
      }

      const updated = await bookingRepository.cancelConditional(tx, id, existing.status);
      if (updated.count === 0) {
        throw new AppError('Booking status changed concurrently, please retry', 409, 'CONCURRENT_MODIFICATION');
      }

      await bookingSeatRepository.updateStatusByBooking(tx, id, 'RELEASED', null);

      await outboxService.recordEvent(tx, {
        aggregateId: id,
        eventType: 'booking.cancelled',
        payload: {
          bookingId: id,
          customerId,
          eventId: existing.eventId,
          seatIds: existing.seats.map((s) => s.seatId),
          cancelledAt: new Date().toISOString(),
        },
      });

      return bookingRepository.findById(tx, id);
    });
  },

  async getBookingById(id, customerId) {
    const booking = await bookingRepository.findById(prisma, id);
    if (!booking) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }
    if (booking.customerId !== customerId) {
      throw new AppError('You do not have permission to view this booking', 403, 'FORBIDDEN');
    }
    return booking;
  },

  async listMyBookings(customerId, { page, limit }) {
    const { items, total } = await bookingRepository.findByCustomer(prisma, customerId, { page, limit });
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

  async getEventAvailability(eventId) {
    const reservedSeats = await bookingSeatRepository.findActiveByEvent(prisma, eventId);
    return {
      eventId,
      reservedSeats,
    };
  },
};
