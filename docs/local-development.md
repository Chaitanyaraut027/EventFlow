# EventFlow — Local Development (Without Docker)

## 1. Prerequisites
- Node.js >= 20, pnpm
- PostgreSQL (two databases: `eventflow_events` and `eventflow_bookings`)
- Redis & Kafka are **optional** locally (omit `REDIS_URL` and `KAFKA_BROKERS` to run without them)

## 2. Setup & Migrations
```powershell
cd "D:\Event Flow\backend"
pnpm install
pnpm --filter @eventflow/event-service prisma:generate
pnpm --filter @eventflow/event-service prisma:migrate
pnpm --filter @eventflow/booking-service prisma:generate
pnpm --filter @eventflow/booking-service prisma:migrate
```

## 3. Running Services
```powershell
pnpm --filter @eventflow/event-service dev    # :3001
pnpm --filter @eventflow/booking-service dev  # :3002
pnpm --filter @eventflow/api-gateway dev      # :3000
```

## 4. Running Tests
```powershell
pnpm --filter @eventflow/event-service test
pnpm --filter @eventflow/booking-service test
pnpm --filter @eventflow/api-gateway test
```
*(Note: Current Jest suites are unit and mocked-upstream tests; live PostgreSQL, Redis, Kafka, and Socket.IO integration tests require running infrastructure.)*
