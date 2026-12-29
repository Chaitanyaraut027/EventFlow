# EventFlow — Event-Driven Architecture (Kafka & Transactional Outbox)

## 1. Transactional Outbox (`booking-service`)
- Every booking state change (`booking.held`, `booking.confirmed`, `booking.cancelled`, `booking.expired`) writes an `OutboxEvent` row in the **same** `prisma.$transaction` as the `Booking` and `BookingSeat` updates.
- `outbox.publisher.js` polls unpublished rows using `FOR UPDATE SKIP LOCKED` so multiple publisher instances do not claim the same row.
- Publishes versioned envelopes (`eventId`, `eventType`, `eventVersion: 1`, `occurredAt`, `producer`, `aggregateId`, `data`) to Kafka with `key: aggregateId`.
- **At-least-once delivery**: If the process crashes after Kafka `send()` but before updating `publishedAt`, the event will be redelivered on retry.

## 2. Idempotent Consumer (`event-service`)
- `consumer.js` subscribes to `booking.confirmed`, `booking.cancelled`, `booking.expired`.
- `stats.service.js` runs inside `prisma.$transaction`: checks `ProcessedKafkaEvent` by `eventId`; if new, inserts `ProcessedKafkaEvent` and upserts `EventBookingStats` atomically.
