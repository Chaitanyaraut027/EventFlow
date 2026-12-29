import prisma from '../../config/database.js';

export const bookingRepository = {
  create(db = prisma, data) {
    return db.booking.create({ data });
  },

  findById(db = prisma, id) {
    return db.booking.findUnique({
      where: { id },
      include: { seats: true },
    });
  },

  async findByCustomer(db = prisma, customerId, { page, limit }) {
    const where = { customerId };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      db.booking.findMany({
        where,
        skip,
        take: limit,
        include: { seats: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      db.booking.count({ where }),
    ]);

    return { items, total };
  },

  confirmConditional(db = prisma, id, now = new Date()) {
    return db.booking.updateMany({
      where: {
        id,
        status: 'HELD',
        expiresAt: { gt: now },
      },
      data: { status: 'CONFIRMED' },
    });
  },

  cancelConditional(db = prisma, id, expectedStatus) {
    return db.booking.updateMany({
      where: {
        id,
        status: expectedStatus,
      },
      data: { status: 'CANCELLED' },
    });
  },
};
