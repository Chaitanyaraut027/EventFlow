# EventFlow — Observability

- **Request IDs**: `requestIdMiddleware` in `api-gateway` and `booking-service` validates or generates `x-request-id` and returns it in response headers.
- **Structured Logging**: `api-gateway` uses **Pino** (`src/config/logger.js`) with `authorization` and `cookie` headers redacted; `booking-service` uses JSON structured logging (`src/utils/logger.js`).
- **Prometheus Metrics**: `api-gateway/src/observability/metrics.js` exposes `GET /metrics` with `http_requests_total` and `http_request_duration_seconds`.
- **Health & Readiness**:
  - `GET /health` on all 3 apps (process liveness).
  - `GET /ready` on `event-service` and `booking-service` (checks PostgreSQL `SELECT 1`), and on `api-gateway` (checks `event-service` and `booking-service` `/health`).
