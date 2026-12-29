# EventFlow — Security & Trust Boundary

## 1. API Gateway Authentication & RBAC
- `stripUntrustedHeaders` (`api-gateway/src/middleware/auth.middleware.js`) deletes any client-supplied `x-user-id`, `x-user-role`, `x-organizer-id`, or `x-customer-id` headers.
- `authenticateJwt` verifies `Authorization: Bearer <token>` (`JWT_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`, `exp`).
- `requireRole('ORGANIZER' | 'CUSTOMER')` enforces RBAC (`403 FORBIDDEN`).
- `createServiceProxy` forwards trusted `x-user-id` and `x-user-role` to downstream services.

## 2. Downstream Service Trust Boundary
- `event-service` and `booking-service` read `x-user-id` from the gateway (or `x-organizer-id` / `x-customer-id` in `development`/`test` only, disabled in `production`).
- Ownership is enforced on every mutation (venues, seats, events, categories, images, bookings).
- All inputs are validated with Zod; Helmet, CORS, and body size limits (`1mb`) are enabled.
