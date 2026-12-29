import prisma from '../../config/database.js';

export const idempotencyRepository = {
  findRecord(db = prisma, { customerId, operation, idempotencyKey }) {
    return db.idempotencyRecord.findUnique({
      where: {
        customerId_operation_idempotencyKey: {
          customerId,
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
    return db.idempotencyRecord.deleteMany({ where: { id } });
  },

  deleteExpired(db = prisma, now = new Date()) {
    return db.idempotencyRecord.deleteMany({
      where: { expiresAt: { lt: now } },
    });
  },
};
