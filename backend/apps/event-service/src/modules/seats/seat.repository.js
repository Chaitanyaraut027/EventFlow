import prisma from '../../config/database.js';

export const seatRepository = {
  createMany(db = prisma, seatsData) {
    return db.seat.createManyAndReturn({
      data: seatsData,
    });
  },

  findById(db = prisma, id) {
    return db.seat.findUnique({
      where: { id },
      include: { venue: true },
    });
  },

  async findByVenue(db = prisma, venueId, { page, limit, section, rowLabel, isActive }) {
    const where = {
      venueId,
      ...(section !== undefined && { section }),
      ...(rowLabel !== undefined && { rowLabel }),
      ...(isActive !== undefined && { isActive }),
    };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      db.seat.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ section: 'asc' }, { rowLabel: 'asc' }, { seatNumber: 'asc' }],
      }),
      db.seat.count({ where }),
    ]);

    return { items, total };
  },

  update(db = prisma, id, data) {
    return db.seat.update({
      where: { id },
      data,
    });
  },

  delete(db = prisma, id) {
    return db.seat.delete({ where: { id } });
  },

  countActiveByVenue(db = prisma, venueId) {
    return db.seat.count({
      where: { venueId, isActive: true },
    });
  },

  hasActivePublishedEvents(db = prisma, venueId, now = new Date()) {
    return db.event.count({
      where: {
        venueId,
        status: 'PUBLISHED',
        endDateTime: { gt: now },
      },
    });
  },
};
