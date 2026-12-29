# EventFlow — API Gateway

Central entry point for frontend requests, handling JWT authentication, RBAC, trusted identity propagation, request ID correlation, and reverse proxying to Event Service and Booking Service.

## Trust Boundary

- Incoming untrusted headers (`x-user-id`, `x-user-role`, `x-organizer-id`, `x-customer-id`) are stripped at the gateway before routing.
- After JWT verification, the gateway injects `x-user-id` and `x-user-role` for downstream services.
- In production, downstream services must only be reachable via internal Docker networking.

## Setup & Testing

```bash
pnpm install
cp .env.example .env
pnpm dev
pnpm test
```
