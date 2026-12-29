import prisma from '../../config/database.js';

export const venueRepository = {
  create(db = prisma, data) {
    return db.venue.create({ data });
  },

  findById(db = prisma, id) {
    return db.venue.findUnique({ where: { id } });
  },

  async findMany(db = prisma, { page, limit, city }) {
    const where = city ? { city: { equals: city, mode: 'insensitive' } } : {};
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      db.venue.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      db.venue.count({ where }),
    ]);

    return { items, total };
  },

  update(db = prisma, id, data) {
    return db.venue.update({
      where: { id },
      data,
    });
  },

  delete(db = prisma, id) {
    return db.venue.delete({ where: { id } });
  },

  countActiveSeats(db = prisma, venueId) {
    return db.seat.count({
      where: { venueId, isActive: true },
    });
  },

  countEvents(db = prisma, venueId) {
    return db.event.count({
      where: { venueId },
    });
  },
};
