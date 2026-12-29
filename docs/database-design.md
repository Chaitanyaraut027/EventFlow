# EventFlow — Database Design

Each business microservice owns an independent PostgreSQL database with **no cross-service foreign keys**.

## 1. Event Service (`eventflow_events`)

Defined in `backend/apps/event-service/prisma/schema.prisma` and `prisma/migrations/20261228000000_init/migration.sql`:
- **Venue**: `organizerId`, `name`, `address`, `city`, `state`, `country`, `capacity` (`CHECK capacity > 0`).
- **Seat**: `venueId` (FK `onDelete: Cascade`), `seatNumber`, `rowLabel`, `section`, `isActive`. `@@unique([venueId, seatNumber])`.
- **Event**: `organizerId`, `venueId` (FK `onDelete: Restrict`), `title`, `eventType`, `startDateTime`, `endDateTime` (`CHECK endDateTime > startDateTime`), `status` (`DRAFT`, `PUBLISHED`, `CANCELLED`, `COMPLETED`).
- **TicketCategory**: `eventId` (FK `onDelete: Cascade`), `price` (`Decimal(10, 2)`, `CHECK price >= 0`), `totalQuantity` (`CHECK totalQuantity > 0`), `isArchived`. `@@unique([eventId, name])`.
- **EventImage**: `eventId` (FK `onDelete: Cascade`), `imageUrl`, `imageType`, `displayOrder`.
- **IdempotencyRecord**: `@@unique([organizerId, operation, idempotencyKey])`.
- **EventBookingStats** & **ProcessedKafkaEvent**: Read-model projection and deduplication table for Kafka consumer.

## 2. Booking Service (`eventflow_bookings`)

Defined in `backend/apps/booking-service/prisma/schema.prisma` and `prisma/migrations/20261228000000_init/migration.sql`:
- **Booking**: `customerId`, `eventId` (external UUID), `status` (`HELD`, `CONFIRMED`, `EXPIRED`, `CANCELLED`), `expiresAt`.
- **BookingSeat**: `bookingId` (FK `onDelete: Cascade`), `eventId`, `seatId` (external UUID), `status` (`HELD`, `CONFIRMED`, `RELEASED`).
- **IdempotencyRecord**: `@@unique([customerId, operation, idempotencyKey])`.
- **OutboxEvent**: `aggregateType`, `aggregateId`, `eventType`, `payload`, `publishedAt`, `attempts`, `lastError`.

## 3. Partial Unique Index (Double-Booking Protection)

```sql
CREATE UNIQUE INDEX unique_active_event_seat
ON "BookingSeat" ("eventId", "seatId")
WHERE status IN ('HELD', 'CONFIRMED');
```

This guarantees that only one active (`HELD` or `CONFIRMED`) reservation can exist per `(eventId, seatId)` while preserving `RELEASED` historical rows so seats can be re-booked after cancellation or expiration.
