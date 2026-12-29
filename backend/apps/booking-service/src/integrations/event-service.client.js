import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { CircuitBreaker } from './circuit-breaker.js';

const breaker = new CircuitBreaker({ failureThreshold: 5, resetTimeoutMs: 15000 });

export const eventServiceClient = {
  async validateEventAndSeats({ eventId, seatIds, requestId }) {
    return breaker.execute(async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), env.EVENT_SERVICE_TIMEOUT_MS);

    try {
      const eventRes = await fetch(`${env.EVENT_SERVICE_URL}/api/v1/events/${eventId}`, {
        headers: requestId ? { 'x-request-id': requestId } : {},
        signal: controller.signal,
      });

      if (eventRes.status === 404) {
        throw new AppError('Event not found or not published', 404, 'EVENT_NOT_FOUND');
      }
      if (!eventRes.ok) {
        throw new AppError('Event Service unavailable', 503, 'EVENT_SERVICE_UNAVAILABLE');
      }

      const eventPayload = await eventRes.json();
      const event = eventPayload.data;

      if (!event || event.status !== 'PUBLISHED') {
        throw new AppError('Event is not eligible for booking', 409, 'EVENT_NOT_PUBLISHED');
      }

      const now = new Date();
      if (new Date(event.endDateTime) <= now) {
        throw new AppError('Event has already ended', 409, 'EVENT_ENDED');
      }

      const seatsRes = await fetch(
        `${env.EVENT_SERVICE_URL}/api/v1/venues/${event.venueId}/seats?limit=200&isActive=true`,
        {
          headers: requestId ? { 'x-request-id': requestId } : {},
          signal: controller.signal,
        }
      );

      if (!seatsRes.ok) {
        throw new AppError('Event Service unavailable', 503, 'EVENT_SERVICE_UNAVAILABLE');
      }

      const seatsPayload = await seatsRes.json();
      const activeSeats = seatsPayload.data || [];
      const activeSeatIds = new Set(activeSeats.map((s) => s.id));

      for (const seatId of seatIds) {
        if (!activeSeatIds.has(seatId)) {
          throw new AppError(
            `Seat ${seatId} does not exist, is inactive, or does not belong to event venue`,
            400,
            'INVALID_SEAT_SELECTION'
          );
        }
      }

      return { event };
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }
      if (err.name === 'AbortError') {
        throw new AppError('Event Service request timed out', 503, 'EVENT_SERVICE_TIMEOUT');
      }
      throw new AppError('Event Service unavailable', 503, 'EVENT_SERVICE_UNAVAILABLE');
    } finally {
      clearTimeout(timeout);
    }
    });
  },
};
