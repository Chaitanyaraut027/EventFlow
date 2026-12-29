# EventFlow — Idempotency

Implemented in `event-service/src/modules/idempotency/` and `booking-service/src/modules/idempotency/`.

## 1. Execution Flow
1. Client sends `Idempotency-Key` header on `POST` creation endpoints.
2. `hashRequest(payload)` recursively sorts object keys (`canonicalize`) and computes a 64-char **SHA-256** hex digest.
3. Looks up `IdempotencyRecord` by `(organizerId|customerId, operation, idempotencyKey)`:
   - Expired → deleted and treated as new.
   - Hash mismatch → `409 IDEMPOTENCY_CONFLICT`.
   - `COMPLETED` → replays saved `responseStatus` and `responseBody`.
   - `PROCESSING` → `409 IDEMPOTENCY_IN_PROGRESS`.
4. Inserts `PROCESSING` record; concurrent race hits `P2002` → `409 IDEMPOTENCY_IN_PROGRESS`.
5. Executes business write + `markCompleted` inside one `prisma.$transaction`.
6. On failure, transaction rolls back and `catch` deletes the `PROCESSING` record so retries are not blocked.
