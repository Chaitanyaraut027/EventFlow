import prisma from '../../config/database.js';

export const statsService = {
  async handleBookingEvent(envelope, db = prisma) {
    const { eventId, eventType, data } = envelope;
    if (!eventId || !eventType || !data?.eventId) {
      return { processed: false, reason: 'INVALID_ENVELOPE' };
    }

    return db.$transaction(async (tx) => {
      const existing = await tx.processedKafkaEvent.findUnique({
        where: { eventId },
      });

      if (existing) {
        return { processed: false, reason: 'DUPLICATE_EVENT' };
      }

      await tx.processedKafkaEvent.create({
        data: { eventId, eventType },
      });

      const incrementField =
        eventType === 'booking.confirmed'
          ? 'confirmedBookingCount'
          : eventType === 'booking.cancelled'
            ? 'cancelledBookingCount'
            : eventType === 'booking.expired'
              ? 'expiredBookingCount'
              : null;

      if (incrementField) {
        await tx.eventBookingStats.upsert({
          where: { eventId: data.eventId },
          create: {
            eventId: data.eventId,
            [incrementField]: 1,
          },
          update: {
            [incrementField]: { increment: 1 },
          },
        });
      }

      return { processed: true };
    });
  },
};
