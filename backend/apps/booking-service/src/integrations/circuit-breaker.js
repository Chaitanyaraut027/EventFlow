import { AppError } from '../utils/errors.js';

export class CircuitBreaker {
  constructor({ failureThreshold = 5, resetTimeoutMs = 15000 } = {}) {
    this.failureThreshold = failureThreshold;
    this.resetTimeoutMs = resetTimeoutMs;
    this.state = 'CLOSED';
    this.failureCount = 0;
    this.nextAttemptAt = 0;
  }

  async execute(fn) {
    if (this.state === 'OPEN') {
      if (Date.now() < this.nextAttemptAt) {
        throw new AppError(
          'Event Service circuit breaker is OPEN',
          503,
          'EVENT_SERVICE_CIRCUIT_OPEN'
        );
      }
      this.state = 'HALF_OPEN';
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure(err);
      throw err;
    }
  }

  onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  onFailure(err) {
    // Do not trip circuit breaker on 4xx client errors
    if (err instanceof AppError && err.statusCode >= 400 && err.statusCode < 500) {
      return;
    }

    this.failureCount += 1;
    if (this.failureCount >= this.failureThreshold || this.state === 'HALF_OPEN') {
      this.state = 'OPEN';
      this.nextAttemptAt = Date.now() + this.resetTimeoutMs;
    }
  }
}
