import http from 'node:http';
import jwt from 'jsonwebtoken';
import request from 'supertest';

const JWT_SECRET = 'dev-jwt-secret-change-in-production-32chars';

let mockEventServer;
let mockBookingServer;
let app;

function signToken(payload, options = {}) {
  return jwt.sign(payload, JWT_SECRET, {
    issuer: 'eventflow',
    audience: 'eventflow-api',
    expiresIn: '1h',
    ...options,
  });
}

beforeAll(async () => {
  mockEventServer = http.createServer((req, res) => {
    if (req.url === '/slow') {
      setTimeout(() => {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      }, 500);
      return;
    }

    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({
          service: 'event-service',
          method: req.method,
          url: req.url,
          headers: {
            'x-user-id': req.headers['x-user-id'],
            'x-user-role': req.headers['x-user-role'],
            'x-organizer-id': req.headers['x-organizer-id'],
            'x-request-id': req.headers['x-request-id'],
          },
          body: body ? JSON.parse(body) : null,
        })
      );
    });
  });

  mockBookingServer = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({
          service: 'booking-service',
          method: req.method,
          url: req.url,
          headers: {
            'x-user-id': req.headers['x-user-id'],
            'x-user-role': req.headers['x-user-role'],
            'x-request-id': req.headers['x-request-id'],
          },
          body: body ? JSON.parse(body) : null,
        })
      );
    });
  });

  await new Promise((resolve) => mockEventServer.listen(0, resolve));
  await new Promise((resolve) => mockBookingServer.listen(0, resolve));

  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.JWT_ISSUER = 'eventflow';
  process.env.JWT_AUDIENCE = 'eventflow-api';
  process.env.EVENT_SERVICE_URL = `http://127.0.0.1:${mockEventServer.address().port}`;
  process.env.BOOKING_SERVICE_URL = `http://127.0.0.1:${mockBookingServer.address().port}`;
  process.env.UPSTREAM_TIMEOUT_MS = '200';

  const mod = await import('../src/app.js');
  app = mod.default;
});

afterAll(async () => {
  await new Promise((resolve) => mockEventServer.close(resolve));
  await new Promise((resolve) => mockBookingServer.close(resolve));
});

describe('API Gateway', () => {
  it('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /ready returns 200 when both upstreams are up', async () => {
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ready',
      dependencies: { eventService: 'up', bookingService: 'up' },
    });
  });

  it('routes public GET /api/v1/events with query params and strips spoofed headers', async () => {
    const res = await request(app)
      .get('/api/v1/events?city=Mumbai&page=2')
      .set('x-user-id', 'spoofed-id')
      .set('x-organizer-id', 'spoofed-org')
      .set('x-request-id', 'req-12345678');

    expect(res.status).toBe(200);
    expect(res.body.service).toBe('event-service');
    expect(res.body.url).toBe('/api/v1/events?city=Mumbai&page=2');
    expect(res.body.headers['x-user-id']).toBeUndefined();
    expect(res.body.headers['x-organizer-id']).toBeUndefined();
    expect(res.body.headers['x-request-id']).toBe('req-12345678');
  });

  it('rejects missing, invalid, and expired JWTs with 401', async () => {
    const missing = await request(app).post('/api/v1/venues').send({});
    expect(missing.status).toBe(401);

    const invalid = await request(app)
      .post('/api/v1/venues')
      .set('Authorization', 'Bearer bad.token.here')
      .send({});
    expect(invalid.status).toBe(401);

    const expiredToken = signToken({ sub: 'user-1', role: 'ORGANIZER' }, { expiresIn: '-10s' });
    const expired = await request(app)
      .post('/api/v1/venues')
      .set('Authorization', `Bearer ${expiredToken}`)
      .send({});
    expect(expired.status).toBe(401);
    expect(expired.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('enforces RBAC: rejects CUSTOMER on organizer route and ORGANIZER on customer route', async () => {
    const customerToken = signToken({ sub: 'cust-1', role: 'CUSTOMER' });
    const organizerToken = signToken({ sub: 'org-1', role: 'ORGANIZER' });

    const r1 = await request(app)
      .post('/api/v1/venues')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Arena' });
    expect(r1.status).toBe(403);

    const r2 = await request(app)
      .post('/api/v1/bookings/hold')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ eventId: 'e1', seatIds: ['s1'] });
    expect(r2.status).toBe(403);
  });

  it('propagates trusted x-user-id and x-user-role on valid JWT', async () => {
    const token = signToken({ sub: '550e8400-e29b-41d4-a716-446655440000', role: 'CUSTOMER' });
    const res = await request(app)
      .post('/api/v1/bookings/hold')
      .set('Authorization', `Bearer ${token}`)
      .set('x-user-id', 'spoofed-attacker-id')
      .send({ eventId: 'e1', seatIds: ['s1'] });

    expect(res.status).toBe(200);
    expect(res.body.service).toBe('booking-service');
    expect(res.body.headers['x-user-id']).toBe('550e8400-e29b-41d4-a716-446655440000');
    expect(res.body.headers['x-user-role']).toBe('CUSTOMER');
  });
});
