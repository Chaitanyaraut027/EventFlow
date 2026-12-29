import prisma from '../../config/database.js';

export const bookingSeatRepository = {
  createMany(db = prisma, seatsData) {
    return db.bookingSeat.createManyAndReturn({
      data: seatsData,
    });
  },

  updateStatusByBooking(db = prisma, bookingId, status, expiresAt = undefined) {
    return db.bookingSeat.updateMany({
      where: { bookingId },
      data: {
        status,
        ...(expiresAt !== undefined && { expiresAt }),
      },
    });
  },

  findActiveByEvent(db = prisma, eventId) {
    return db.bookingSeat.findMany({
      where: {
        eventId,
        status: { in: ['HELD', 'CONFIRMED'] },
      },
      select: {
        seatId: true,
        status: true,
        expiresAt: true,
      },
    });
  },
};
