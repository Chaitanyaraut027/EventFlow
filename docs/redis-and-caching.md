# EventFlow — Redis & Caching

## 1. Event Service Cache-Aside (`event-service/src/cache/event-cache.js`)
- Caches published event listings (`events:list:...`) and published event details (`events:detail:<id>`) with configurable `CACHE_TTL_SECONDS` (default `60s`).
- `invalidateEvent(eventId)` clears the detail key and `events:list:*` keys.
- **Graceful Degradation**: If `REDIS_URL` is unset or Redis throws an error, `eventCache` returns `null` / no-ops and falls back to PostgreSQL.

## 2. API Gateway Distributed Rate Limiting (`api-gateway/src/middleware/rate-limit.middleware.js`)
- Fixed-window counter using Redis `INCR` + `EXPIRE`.
- Keyed by `rl:user:<id>` for authenticated users (`RATE_LIMIT_MAX_AUTH`, default `60`) and `rl:ip:<ip>` for public requests (`RATE_LIMIT_MAX_PUBLIC`, default `100`).
- Returns `429 RATE_LIMIT_EXCEEDED` with `Retry-After` and `X-RateLimit-*` headers.
- **Graceful Degradation**: Fails open if Redis is unavailable so legitimate traffic is not blocked.
