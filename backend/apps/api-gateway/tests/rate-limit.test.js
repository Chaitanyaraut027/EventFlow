import { createRateLimiter } from '../src/middleware/rate-limit.middleware.js';

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    body: null,
    headers,
    setHeader(k, v) {
      headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Redis Rate Limiter Middleware', () => {
  it('allows requests under limit and sets rate-limit headers', async () => {
    const mockRedis = {
      incr: async () => 1,
      expire: async () => 1,
    };
    const limiter = createRateLimiter({ clientProvider: () => mockRedis });
    const req = { ip: '127.0.0.1', requestId: 'req-1' };
    const res = createMockRes();
    let nextCalled = false;

    await limiter(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
    expect(res.headers['X-RateLimit-Limit']).toBeDefined();
    expect(res.headers['X-RateLimit-Remaining']).toBeDefined();
  });

  it('returns 429 when limit is exceeded', async () => {
    const mockRedis = {
      incr: async () => 1000,
      expire: async () => 1,
    };
    const limiter = createRateLimiter({ clientProvider: () => mockRedis });
    const req = { user: { id: 'user-1' }, ip: '127.0.0.1', requestId: 'req-2' };
    const res = createMockRes();
    let nextCalled = false;

    await limiter(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(false);
    expect(res.statusCode).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('gracefully degrades (allows request) when Redis throws', async () => {
    const mockRedis = {
      incr: async () => {
        throw new Error('ECONNREFUSED');
      },
    };
    const limiter = createRateLimiter({ clientProvider: () => mockRedis });
    const req = { ip: '127.0.0.1', requestId: 'req-3' };
    const res = createMockRes();
    let nextCalled = false;

    await limiter(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
  });
});
