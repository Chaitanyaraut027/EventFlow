import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';
import { expirationService } from './expiration.service.js';

let timer = null;

export function startExpirationWorker() {
  if (timer) return;

  timer = setInterval(async () => {
    try {
      const count = await expirationService.expireBatch();
      if (count > 0) {
        logger.info('Expired held bookings', { count });
      }
    } catch (err) {
      logger.error('Expiration worker error', { error: err.message });
    }
  }, env.EXPIRATION_WORKER_INTERVAL_MS);

  timer.unref();
}

export function stopExpirationWorker() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
