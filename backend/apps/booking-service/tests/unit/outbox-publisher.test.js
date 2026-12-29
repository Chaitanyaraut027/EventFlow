import {
  buildOutboxEnvelope,
  processOutboxBatch,
} from '../../src/modules/outbox/outbox.publisher.js';

describe('Outbox Publisher', () => {
  it('builds a versioned event envelope', () => {
    const now = new Date('2027-01-01T00:00:00.000Z');
    const envelope = buildOutboxEnvelope({
      id: 'evt-1',
      eventType: 'booking.confirmed',
      aggregateId: 'bkg-1',
      createdAt: now,
      payload: { bookingId: 'bkg-1' },
    });

    expect(envelope).toEqual({
      eventId: 'evt-1',
      eventType: 'booking.confirmed',
      eventVersion: 1,
      occurredAt: '2027-01-01T00:00:00.000Z',
      producer: 'booking-service',
      aggregateId: 'bkg-1',
      data: { bookingId: 'bkg-1' },
    });
  });

  it('marks outbox event published on success and increments attempts on failure', async () => {
    const updates = [];
    const mockDb = {
      $queryRaw: async () => [
        {
          id: 'out-1',
          aggregateType: 'Booking',
          aggregateId: 'bkg-1',
          eventType: 'booking.confirmed',
          payload: { bookingId: 'bkg-1' },
          createdAt: new Date(),
          attempts: 0,
        },
        {
          id: 'out-2',
          aggregateType: 'Booking',
          aggregateId: 'bkg-2',
          eventType: 'booking.cancelled',
          payload: { bookingId: 'bkg-2' },
          createdAt: new Date(),
          attempts: 0,
        },
      ],
      outboxEvent: {
        update: async (args) => {
          updates.push(args);
        },
      },
    };

    const mockPublisher = async ({ key }) => {
      if (key === 'bkg-2') {
        throw new Error('Kafka broker down');
      }
    };

    const published = await processOutboxBatch({ db: mockDb, publisher: mockPublisher });
    expect(published).toBe(1);
    expect(updates[0].where.id).toBe('out-1');
    expect(updates[0].data.publishedAt).toBeInstanceOf(Date);
    expect(updates[1].where.id).toBe('out-2');
    expect(updates[1].data.attempts).toEqual({ increment: 1 });
    expect(updates[1].data.lastError).toBe('Kafka broker down');
  });
});
