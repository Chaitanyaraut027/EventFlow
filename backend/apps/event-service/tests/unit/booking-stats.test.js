import { statsService } from '../../src/modules/booking-stats/stats.service.js';

describe('EventBookingStats Idempotent Consumer', () => {
  it('processes a new booking.confirmed event once and ignores duplicates', async () => {
    const processed = new Set();
    let confirmedCount = 0;

    const mockDb = {
      $transaction: async (fn) =>
        fn({
          processedKafkaEvent: {
            findUnique: async ({ where }) =>
              processed.has(where.eventId) ? { eventId: where.eventId } : null,
            create: async ({ data }) => {
              processed.add(data.eventId);
            },
          },
          eventBookingStats: {
            upsert: async () => {
              confirmedCount += 1;
            },
          },
        }),
    };

    const envelope = {
      eventId: 'msg-1',
      eventType: 'booking.confirmed',
      data: { eventId: 'evt-1' },
    };

    const r1 = await statsService.handleBookingEvent(envelope, mockDb);
    const r2 = await statsService.handleBookingEvent(envelope, mockDb);

    expect(r1).toEqual({ processed: true });
    expect(r2).toEqual({ processed: false, reason: 'DUPLICATE_EVENT' });
    expect(confirmedCount).toBe(1);
  });
});
