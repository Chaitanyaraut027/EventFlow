# EventFlow — System Architecture

## 1. Overview

EventFlow is a microservices-based event booking platform built with **Node.js (ES Modules)**, **Express.js**, **PostgreSQL**, **Prisma ORM**, **Redis**, **Apache Kafka (KafkaJS)**, and **Socket.IO**.

It consists of **two business microservices** and **one infrastructure entry point**:

1. **API Gateway** (`backend/apps/api-gateway`, port `3000`): Reverse proxy, JWT verification, RBAC, Redis distributed rate limiting, request ID correlation, Prometheus `/metrics`, and Socket.IO server.
2. **Event Service** (`backend/apps/event-service`, port `3001`): Owns venues, physical seats, events, ticket categories, event images, Redis event caching, and a Kafka consumer for `EventBookingStats`.
3. **Booking Service** (`backend/apps/booking-service`, port `3002`): Owns bookings, seat holds, confirmations, cancellations, expiration worker, Event Service HTTP client + circuit breaker, and Transactional Outbox + Kafka producer.

## 2. Architecture Diagram

```mermaid
flowchart LR
  Client -->|HTTP / WebSocket| GW["API Gateway :3000"]
  GW -->|REST + x-user-id| ES["Event Service :3001"]
  GW -->|REST + x-user-id| BS["Booking Service :3002"]
  GW <-->|Rate Limit| Redis[(Redis)]
  ES <-->|Cache-Aside| Redis
  ES --> PG1[(PostgreSQL: eventflow_events)]
  BS --> PG2[(PostgreSQL: eventflow_bookings)]
  BS -->|REST Validate| ES
  BS -->|Outbox Publisher| Kafka[(Kafka)]
  Kafka -->|Consumer| ES
```

## 3. Related Documentation

- [Database Design](./database-design.md)
- [Booking Lifecycle](./booking-lifecycle.md)
- [Idempotency](./idempotency.md)
- [Event-Driven Architecture](./event-driven-architecture.md)
- [Redis & Caching](./redis-and-caching.md)
- [Security](./security.md)
- [Observability](./observability.md)
- [Local Development](./local-development.md)
- [Interview Preparation](./interview-preparation.md)
