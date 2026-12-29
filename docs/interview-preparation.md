# EventFlow — Interview Preparation

## Key Topics & Trade-offs
1. **Partial Unique Index vs. Standard Unique Constraint**: `unique_active_event_seat` (`WHERE status IN ('HELD', 'CONFIRMED')`) prevents double-booking while retaining `RELEASED` history.
2. **External HTTP Calls Outside Transactions**: `booking.service.js` calls `eventServiceClient.validateEventAndSeats` *before* opening `prisma.$transaction` so DB connections/locks are never held during network I/O.
3. **Transactional Outbox + `SKIP LOCKED`**: Guarantees booking state and `OutboxEvent` commit atomically; `FOR UPDATE SKIP LOCKED` prevents multiple publishers from claiming the same row.
4. **Idempotent Consumer**: `stats.service.js` deduplicates by `eventId` in `ProcessedKafkaEvent` inside the same transaction as `EventBookingStats` upsert.

## Known Limitations
- **Socket.IO Availability Bridge**: `emitAvailabilityUpdate(eventId, payload)` is implemented in `api-gateway`, but `booking-service` is not yet wired to publish availability changes over Redis Pub/Sub to trigger it.
- **Live Integration Tests**: Only unit and mocked-upstream tests have been executed; live PostgreSQL concurrency tests require a running database.
