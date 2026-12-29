import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3002),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required').optional(),
  CORS_ORIGIN: z.string().default('*'),
  BODY_LIMIT: z.string().default('1mb'),
  EVENT_SERVICE_URL: z.string().url().default('http://localhost:3001'),
  EVENT_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive().default(3000),
  HOLD_TTL_SECONDS: z.coerce.number().int().positive().default(600),
  IDEMPOTENCY_TTL_HOURS: z.coerce.number().int().positive().default(24),
  EXPIRATION_WORKER_INTERVAL_MS: z.coerce.number().int().positive().default(15000),
  EXPIRATION_BATCH_SIZE: z.coerce.number().int().positive().default(50),
  KAFKA_BROKERS: z.string().optional(),
  KAFKA_CLIENT_ID: z.string().default('booking-service'),
  OUTBOX_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(5000),
  OUTBOX_BATCH_SIZE: z.coerce.number().int().positive().default(50),
  OUTBOX_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
