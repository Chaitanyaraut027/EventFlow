import request from 'supertest';
import app from '../../src/app.js';

describe('Auth, Security & Error Handling', () => {
  it('returns 401 when creating a venue without authentication', async () => {
    const res = await request(app)
      .post('/api/v1/venues')
      .set('Idempotency-Key', 'test-key-1')
      .send({
        name: 'Test Venue',
        address: '123 St',
        city: 'City',
        state: 'State',
        country: 'Country',
        capacity: 100,
      });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('returns 400 when Idempotency-Key header is missing on POST /venues', async () => {
    const res = await request(app)
      .post('/api/v1/venues')
      .set('x-organizer-id', '550e8400-e29b-41d4-a716-446655440000')
      .send({
        name: 'Test Venue',
        address: '123 St',
        city: 'City',
        state: 'State',
        country: 'Country',
        capacity: 100,
      });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: 'MISSING_IDEMPOTENCY_KEY' },
    });
  });

  it('returns 404 with consistent error format for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: 'ROUTE_NOT_FOUND' },
    });
  });
});
