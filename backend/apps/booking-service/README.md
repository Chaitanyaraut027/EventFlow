# EventFlow — Booking Service

Manages temporary seat holds, booking confirmation, cancellation, hold expiration, seat availability queries, idempotency, and transactional outbox events.

## 1. Database Entities & Partial Unique Index

- **Booking**: `HELD`, `CONFIRMED`, `EXPIRED`, `CANCELLED`
- **BookingSeat**: `HELD`, `CONFIRMED`, `RELEASED`
- **IdempotencyRecord**: `PROCESSING`, `COMPLETED`
- **OutboxEvent**: Transactional outbox for `booking.held`, `booking.confirmed`, `booking.cancelled`, `booking.expired`

### Why the Partial Unique Index?

```sql
CREATE UNIQUE INDEX unique_active_event_seat
ON "BookingSeat" ("eventId", "seatId")
WHERE status IN ('HELD', 'CONFIRMED');
```

A standard `@@unique([eventId, seatId])` would prevent re-booking a seat after a previous hold was `RELEASED`. The partial unique index enforces mutual exclusion **only** for active (`HELD` / `CONFIRMED`) reservations while preserving historical `RELEASED` rows.

## 2. Event Service Integration Contract

Before opening a DB transaction, `eventServiceClient.validateEventAndSeats` calls:
- `GET {EVENT_SERVICE_URL}/api/v1/events/:eventId` — verifies `status === 'PUBLISHED'` and `endDateTime > now`.
- `GET {EVENT_SERVICE_URL}/api/v1/venues/:venueId/seats?limit=200&isActive=true` — verifies all requested `seatIds` exist and are active.
- Configurable timeout via `EVENT_SERVICE_TIMEOUT_MS` (returns `503` on timeout or unavailability).

## 3. API Endpoints

- `GET /health`, `GET /ready`
- `POST /api/v1/bookings/hold` (requires `Idempotency-Key`)
- `POST /api/v1/bookings/:id/confirm`
- `POST /api/v1/bookings/:id/cancel`
- `GET /api/v1/bookings/my` (paginated)
- `GET /api/v1/bookings/:id`
- `GET /api/v1/events/:eventId/availability`

## 4. Setup & Testing

```bash
pnpm install
cp .env.example .env
pnpm prisma:generate
pnpm prisma:migrate
pnpm dev
pnpm test
```

## 5. Known Limitations

- PostgreSQL integration & concurrency tests require a live database configured via `DATABASE_URL`.
- Kafka publisher worker for `OutboxEvent` will be wired in the Kafka integration stage.
