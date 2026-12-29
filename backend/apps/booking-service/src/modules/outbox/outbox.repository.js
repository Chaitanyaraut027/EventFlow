import prisma from '../../config/database.js';

export const outboxRepository = {
  create(db = prisma, data) {
    return db.outboxEvent.create({ data });
  },

  findPending(db = prisma, limit = 50) {
    return db.outboxEvent.findMany({
      where: { publishedAt: null },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
  },
};
