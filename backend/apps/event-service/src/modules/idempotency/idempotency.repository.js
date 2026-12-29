import prisma from '../../config/database.js';

export const idempotencyRepository = {
  findRecord(db = prisma, { organizerId, operation, idempotencyKey }) {
    return db.idempotencyRecord.findUnique({
      where: {
        organizerId_operation_idempotencyKey: {
          organizerId,
          operation,
          idempotencyKey,
        },
      },
    });
  },

  createProcessing(db = prisma, data) {
    return db.idempotencyRecord.create({
      data: {
        ...data,
        status: 'PROCESSING',
      },
    });
  },

  markCompleted(db = prisma, id, { responseStatus, responseBody }) {
    return db.idempotencyRecord.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        responseStatus,
        responseBody,
      },
    });
  },

  deleteById(db = prisma, id) {
    return db.idempotencyRecord.deleteMany({
      where: { id },
    });
  },

  deleteExpired(db = prisma, now = new Date()) {
    return db.idempotencyRecord.deleteMany({
      where: {
        expiresAt: { lt: now },
      },
    });
  },
};
