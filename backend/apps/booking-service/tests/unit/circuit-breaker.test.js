import { CircuitBreaker } from '../../src/integrations/circuit-breaker.js';
import { AppError } from '../../src/utils/errors.js';

describe('CircuitBreaker', () => {
  it('transitions CLOSED -> OPEN -> HALF_OPEN -> CLOSED', async () => {
    const breaker = new CircuitBreaker({ failureThreshold: 2, resetTimeoutMs: 50 });

    const fail = () => breaker.execute(async () => {
      throw new AppError('Upstream down', 503, 'UNAVAILABLE');
    });

    await expect(fail()).rejects.toThrow('Upstream down');
    expect(breaker.state).toBe('CLOSED');

    await expect(fail()).rejects.toThrow('Upstream down');
    expect(breaker.state).toBe('OPEN');

    await expect(breaker.execute(async () => 'ok')).rejects.toThrow(
      'Event Service circuit breaker is OPEN'
    );

    await new Promise((r) => setTimeout(r, 60));

    const res = await breaker.execute(async () => 'recovered');
    expect(res).toBe('recovered');
    expect(breaker.state).toBe('CLOSED');
  });

  it('does not trip on 4xx client errors', async () => {
    const breaker = new CircuitBreaker({ failureThreshold: 1, resetTimeoutMs: 100 });
    await expect(
      breaker.execute(async () => {
        throw new AppError('Not found', 404, 'NOT_FOUND');
      })
    ).rejects.toThrow('Not found');

    expect(breaker.state).toBe('CLOSED');
  });
});
