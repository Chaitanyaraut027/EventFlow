import prisma from '../../config/database.js';
import { env } from '../../config/env.js';
import { bookingSeatRepository } from '../booking-seats/booking-seat.repository.js';
import { outboxService } from '../outbox/outbox.service.js';

export const expirationService = {
  async expireBatch(batchSize = env.EXPIRATION_BATCH_SIZE) {
    const now = new Date();

    const candidates = await prisma.booking.findMany({
      where: {
        status: 'HELD',
        expiresAt: { lte: now },
      },
      take: batchSize,
      orderBy: { expiresAt: 'asc' },
      select: { id: true, customerId: true, eventId: true },
    });

    let expiredCount = 0;

    for (const candidate of candidates) {
      const expired = await prisma.$transaction(async (tx) => {
        const updated = await tx.booking.updateMany({
          where: {
            id: candidate.id,
            status: 'HELD',
            expiresAt: { lte: now },
          },
          data: { status: 'EXPIRED' },
        });

        if (updated.count === 0) {
          return false;
        }

        await bookingSeatRepository.updateStatusByBooking(tx, candidate.id, 'RELEASED', null);

        await outboxService.recordEvent(tx, {
          aggregateId: candidate.id,
          eventType: 'booking.expired',
          payload: {
            bookingId: candidate.id,
            customerId: candidate.customerId,
            eventId: candidate.eventId,
            expiredAt: now.toISOString(),
          },
        });

        return true;
      });

      if (expired) {
        expiredCount += 1;
      }
    }

    return expiredCount;
  },
};
