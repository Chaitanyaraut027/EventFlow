import { outboxRepository } from './outbox.repository.js';

export const outboxService = {
  recordEvent(tx, { aggregateType = 'Booking', aggregateId, eventType, payload }) {
    return outboxRepository.create(tx, {
      aggregateType,
      aggregateId,
      eventType,
      payload,
    });
  },
};
