import request from 'supertest';
import app from '../src/app.js';

describe('GET /health', () => {
  it('returns 200 OK with service status', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'event-service',
    });
    expect(typeof res.body.timestamp).toBe('string');
  });
});
