import prisma from '../../config/database.js';

export const eventRepository = {
  create(db = prisma, data) {
    return db.event.create({
      data,
      include: { venue: true },
    });
  },

  findById(db = prisma, id) {
    return db.event.findUnique({
      where: { id },
      include: {
        venue: true,
        ticketCategories: {
          where: { isArchived: false },
          orderBy: { price: 'asc' },
        },
        images: {
          orderBy: { displayOrder: 'asc' },
        },
      },
    });
  },

  async findMany(db = prisma, { page, limit, where }) {
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      db.event.findMany({
        where,
        skip,
        take: limit,
        include: {
          venue: {
            select: { id: true, name: true, city: true, state: true, country: true },
          },
          images: {
            orderBy: { displayOrder: 'asc' },
            take: 1,
          },
        },
        orderBy: [{ startDateTime: 'asc' }, { id: 'asc' }],
      }),
      db.event.count({ where }),
    ]);

    return { items, total };
  },

  update(db = prisma, id, data) {
    return db.event.update({
      where: { id },
      data,
      include: { venue: true },
    });
  },

  updateStatusConditional(db = prisma, id, expectedStatus, newStatus) {
    return db.event.updateMany({
      where: { id, status: expectedStatus },
      data: { status: newStatus },
    });
  },

  delete(db = prisma, id) {
    return db.event.delete({ where: { id } });
  },
};
