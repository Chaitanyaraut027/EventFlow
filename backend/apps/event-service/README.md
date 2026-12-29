# EventFlow — Event Service

Manages venues, physical seating layouts, events, ticket categories, and event images for the EventFlow platform.

## 1. Service Responsibilities

- **Venues**: Create, list, update, and delete venues while enforcing capacity vs. active seat counts.
- **Seats**: Individual and atomic bulk seat creation, filtering, and layout protection against active/upcoming published events.
- **Events**: Draft creation, organizer-scoped management, public discovery of published events, and atomic state transitions (`DRAFT → PUBLISHED`, `DRAFT/PUBLISHED → CANCELLED`).
- **Ticket Categories**: Pricing (`Decimal`), quantities, sale windows, and safe archival after publication.
- **Event Images**: URL-based poster, banner, and gallery metadata with display ordering.
- **Idempotency**: PostgreSQL-backed retry safety for resource-creation endpoints.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
  Venue ||--o{ Seat : "has many (Cascade)"
  Venue ||--o{ Event : "hosts (Restrict)"
  Event ||--o{ TicketCategory : "has many (Cascade)"
  Event ||--o{ EventImage : "has many (Cascade)"
  IdempotencyRecord {
    uuid id PK
    uuid organizerId
    string operation
    string idempotencyKey
    string requestHash
    enum status
  }
```

## 3. Referential Actions & Deletion Policies

| Relationship | Delete Policy | Reason |
|---|---|---|
| `Venue → Seat` | `Cascade` | Seats are dependent on their venue's physical layout. |
| `Venue → Event` | `Restrict` | Prevents deleting a venue while events reference it. |
| `Event → TicketCategory` | `Cascade` | Categories are event-dependent; hard-delete is restricted to `DRAFT` events at the service layer. |
| `Event → EventImage` | `Cascade` | Images are event-dependent; hard-delete is restricted to `DRAFT` events at the service layer. |

## 4. ACID & Idempotency Strategy

- **Atomicity**: Bulk seat creation, event publishing, and draft deletion run inside `prisma.$transaction`.
- **Concurrency**: Conditional status updates (`updateMany` with expected `status`) prevent double-publish races.
- **Idempotency**: `POST` creation endpoints require `Idempotency-Key`, scoped by `(organizerId, operation, idempotencyKey)` with a SHA-256 hash of the canonicalized request body. Failed operations clean up `PROCESSING` records so retries are not blocked.

## 5. API Endpoints

- **Health**: `GET /health`, `GET /ready`
- **Venues**: `POST /api/v1/venues`, `GET /api/v1/venues`, `GET /api/v1/venues/:id`, `PATCH /api/v1/venues/:id`, `DELETE /api/v1/venues/:id`
- **Seats**: `POST /api/v1/venues/:venueId/seats`, `GET /api/v1/venues/:venueId/seats`, `PATCH /api/v1/seats/:id`, `DELETE /api/v1/seats/:id`
- **Events**: `POST /api/v1/events`, `GET /api/v1/events`, `GET /api/v1/events/:id`, `PATCH /api/v1/events/:id`, `DELETE /api/v1/events/:id`, `PATCH /api/v1/events/:id/publish`, `PATCH /api/v1/events/:id/cancel`
- **Ticket Categories**: `POST /api/v1/events/:eventId/categories`, `GET /api/v1/events/:eventId/categories`, `PATCH /api/v1/categories/:id`, `DELETE /api/v1/categories/:id`
- **Event Images**: `POST /api/v1/events/:eventId/images`, `GET /api/v1/events/:eventId/images`, `DELETE /api/v1/images/:id`

## 6. Authentication Assumptions

- In production, the API Gateway will populate `req.user.id` after JWT verification.
- In `development` and `test` environments only, `x-organizer-id` (UUID) is accepted for local testing.

## 7. Setup, Migrations & Testing

```bash
# Install dependencies
pnpm install

# Configure environment
cp .env.example .env

# Generate Prisma Client & run migrations (requires PostgreSQL)
pnpm prisma:generate
pnpm prisma:migrate

# Run in development
pnpm dev

# Run tests
pnpm test
```

## 8. Known Limitations

- PostgreSQL integration tests require a live database configured via `DATABASE_URL`.
- No Kafka/Redis event publishing or cloud image storage is integrated yet.
