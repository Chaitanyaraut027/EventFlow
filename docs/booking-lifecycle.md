# EventFlow — Booking Lifecycle

## 1. State Transitions

```mermaid
stateDiagram-v2
  [*] --> HELD: POST /api/v1/bookings/hold
  HELD --> CONFIRMED: POST /api/v1/bookings/:id/confirm
  HELD --> CANCELLED: POST /api/v1/bookings/:id/cancel
  HELD --> EXPIRED: Expiration Worker (expiresAt <= now)
  CONFIRMED --> CANCELLED: POST /api/v1/bookings/:id/cancel
```

## 2. Hold Workflow (`booking.service.js`)
1. Validates event (`PUBLISHED`, not ended) and active seats via `eventServiceClient.validateEventAndSeats` **before** opening a database transaction.
2. Protected by `CircuitBreaker` (`CLOSED` / `OPEN` / `HALF_OPEN`) and `AbortController` timeout.
3. Opens `prisma.$transaction`: creates `Booking` (`HELD`), creates all `BookingSeat` rows (`HELD`), and inserts `booking.held` into `OutboxEvent`.
4. If any seat violates `unique_active_event_seat`, PostgreSQL throws `P2002` → entire transaction rolls back → `409 RESERVATION_CONFLICT`.

## 3. Confirm, Cancel & Expiration
- **Confirm**: Conditional `updateMany({ where: { id, status: 'HELD', expiresAt: { gt: now } }, data: { status: 'CONFIRMED' } })` prevents confirmation and expiration from winning concurrently.
- **Cancel**: Releases `BookingSeat` rows (`RELEASED`) and records `booking.cancelled` in `OutboxEvent`.
- **Expiration Worker** (`expiration.worker.js` + `expiration.service.js`): Polls in bounded batches, atomically transitions expired `HELD` bookings to `EXPIRED`, marks seats `RELEASED`, and records `booking.expired` in `OutboxEvent`.
