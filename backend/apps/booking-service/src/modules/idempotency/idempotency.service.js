import { Prisma } from '@prisma/client';
import prisma from '../../config/database.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { hashRequest } from '../../utils/hash.js';
import { idempotencyRepository } from './idempotency.repository.js';

export const idempotencyService = {
  async executeIdempotent({ customerId, operation, idempotencyKey, payload, handler }) {
    const requestHash = hashRequest(payload);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + env.IDEMPOTENCY_TTL_HOURS * 60 * 60 * 1000);

    const existing = await idempotencyRepository.findRecord(prisma, {
      customerId,
      operation,
      idempotencyKey,
    });

    if (existing) {
      if (existing.expiresAt > now) {
        if (existing.requestHash !== requestHash) {
          throw new AppError(
            'Idempotency-Key was already used with a different request payload',
            409,
            'IDEMPOTENCY_CONFLICT'
          );
        }
        if (existing.status === 'COMPLETED') {
          return {
            replayed: true,
            statusCode: existing.responseStatus,
            body: existing.responseBody,
          };
        }
        throw new AppError(
          'A request with this Idempotency-Key is currently being processed',
          409,
          'IDEMPOTENCY_IN_PROGRESS'
        );
      }
      await idempotencyRepository.deleteById(prisma, existing.id);
    }

    let record;
    try {
      record = await idempotencyRepository.createProcessing(prisma, {
        customerId,
        operation,
        idempotencyKey,
        requestHash,
        expiresAt,
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError(
          'A request with this Idempotency-Key is currently being processed',
          409,
          'IDEMPOTENCY_IN_PROGRESS'
        );
      }
      throw err;
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        const { statusCode, body } = await handler(tx);
        await idempotencyRepository.markCompleted(tx, record.id, {
          responseStatus: statusCode,
          responseBody: body,
        });
        return { replayed: false, statusCode, body };
      });
      return result;
    } catch (err) {
      await idempotencyRepository.deleteById(prisma, record.id).catch(() => {});
      throw err;
    }
  },

  cleanupExpired() {
    return idempotencyRepository.deleteExpired(prisma, new Date());
  },
};
