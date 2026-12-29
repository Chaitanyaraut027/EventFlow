import prisma from '../../config/database.js';
import { env } from '../../config/env.js';
import { publishKafkaMessage } from '../../kafka/producer.js';
import { logger } from '../../utils/logger.js';

let timer = null;

export function buildOutboxEnvelope(record) {
  return {
    eventId: record.id,
    eventType: record.eventType,
    eventVersion: 1,
    occurredAt: record.createdAt instanceof Date ? record.createdAt.toISOString() : record.createdAt,
    producer: 'booking-service',
    aggregateId: record.aggregateId,
    data: record.payload,
  };
}

export async function processOutboxBatch({
  db = prisma,
  publisher = publishKafkaMessage,
  batchSize = env.OUTBOX_BATCH_SIZE,
  maxAttempts = env.OUTBOX_MAX_ATTEMPTS,
} = {}) {
  const events = await db.$queryRaw`
    SELECT id, "aggregateType", "aggregateId", "eventType", payload, "createdAt", attempts
    FROM "OutboxEvent"
    WHERE "publishedAt" IS NULL AND attempts < ${maxAttempts}
    ORDER BY "createdAt" ASC
    LIMIT ${batchSize}
    FOR UPDATE SKIP LOCKED
  `;

  let publishedCount = 0;

  for (const event of events) {
    const envelope = buildOutboxEnvelope(event);
    try {
      await publisher({
        topic: event.eventType,
        key: event.aggregateId,
        value: envelope,
      });

      await db.outboxEvent.update({
        where: { id: event.id },
        data: { publishedAt: new Date(), lastError: null },
      });
      publishedCount += 1;
    } catch (err) {
      await db.outboxEvent.update({
        where: { id: event.id },
        data: {
          attempts: { increment: 1 },
          lastError: err.message?.slice(0, 500) || 'Unknown publish error',
        },
      });
    }
  }

  return publishedCount;
}

export function startOutboxPublisher() {
  if (timer || !env.KAFKA_BROKERS) return;

  timer = setInterval(async () => {
    try {
      await prisma.$transaction(async (tx) => {
        const count = await processOutboxBatch({ db: tx });
        if (count > 0) {
          logger.info('Published outbox events to Kafka', { count });
        }
      });
    } catch (err) {
      logger.error('Outbox publisher error', { error: err.message });
    }
  }, env.OUTBOX_POLL_INTERVAL_MS);

  timer.unref();
}

export function stopOutboxPublisher() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
