import prisma from '../../config/database.js';

export const categoryRepository = {
  create(db = prisma, data) {
    return db.ticketCategory.create({ data });
  },

  findById(db = prisma, id) {
    return db.ticketCategory.findUnique({
      where: { id },
      include: { event: true },
    });
  },

  findByEvent(db = prisma, eventId) {
    return db.ticketCategory.findMany({
      where: { eventId, isArchived: false },
      orderBy: [{ price: 'asc' }, { createdAt: 'asc' }],
    });
  },

  update(db = prisma, id, data) {
    return db.ticketCategory.update({
      where: { id },
      data,
    });
  },

  archive(db = prisma, id) {
    return db.ticketCategory.update({
      where: { id },
      data: { isArchived: true },
    });
  },

  delete(db = prisma, id) {
    return db.ticketCategory.delete({ where: { id } });
  },
};
