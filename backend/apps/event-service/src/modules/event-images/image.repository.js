import prisma from '../../config/database.js';

export const imageRepository = {
  create(db = prisma, data) {
    return db.eventImage.create({ data });
  },

  findById(db = prisma, id) {
    return db.eventImage.findUnique({
      where: { id },
      include: { event: true },
    });
  },

  findByEvent(db = prisma, eventId) {
    return db.eventImage.findMany({
      where: { eventId },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
  },

  delete(db = prisma, id) {
    return db.eventImage.delete({ where: { id } });
  },
};
