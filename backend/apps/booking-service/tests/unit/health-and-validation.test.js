import request from 'supertest';
import app from '../../src/app.js';
import { holdBookingSchema } from '../../src/modules/bookings/booking.validation.js';
import { hashRequest } from '../../src/utils/hash.js';

describe('Booking Service — Health, Auth & Validation', () => {
  it('GET /health returns 200 OK', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'booking-service',
    });
  });

  it('returns 401 when holding seats without authentication', async () => {
    const res = await request(app)
      .post('/api/v1/bookings/hold')
      .set('Idempotency-Key', 'key-1')
      .send({
        eventId: '550e8400-e29b-41d4-a716-446655440000',
        seatIds: ['550e8400-e29b-41d4-a716-446655440001'],
      });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('returns 400 when Idempotency-Key is missing on POST /bookings/hold', async () => {
    const res = await request(app)
      .post('/api/v1/bookings/hold')
      .set('x-customer-id', '550e8400-e29b-41d4-a716-446655440099')
      .send({
        eventId: '550e8400-e29b-41d4-a716-446655440000',
        seatIds: ['550e8400-e29b-41d4-a716-446655440001'],
      });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: 'MISSING_IDEMPOTENCY_KEY' },
    });
  });

  it('rejects duplicate seatIds in holdBookingSchema', () => {
    const res = holdBookingSchema.safeParse({
      eventId: '550e8400-e29b-41d4-a716-446655440000',
      seatIds: [
        '550e8400-e29b-41d4-a716-446655440001',
        '550e8400-e29b-41d4-a716-446655440001',
      ],
    });
    expect(res.success).toBe(false);
  });

  it('produces deterministic SHA-256 hashes regardless of key order', () => {
    const h1 = hashRequest({ seatIds: ['a', 'b'], eventId: 'e1' });
    const h2 = hashRequest({ eventId: 'e1', seatIds: ['a', 'b'] });
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
