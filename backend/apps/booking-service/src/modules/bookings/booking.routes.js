import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { bookingController } from './booking.controller.js';
import {
  bookingIdParamSchema,
  eventIdParamSchema,
  holdBookingSchema,
  listMyBookingsQuerySchema,
} from './booking.validation.js';

function validate(schemas) {
  return (req, res, next) => {
    try {
      if (schemas.params) req.params = schemas.params.parse(req.params);
      if (schemas.query) req.query = schemas.query.parse(req.query);
      if (schemas.body) req.body = schemas.body.parse(req.body);
      next();
    } catch (err) {
      next(err);
    }
  };
}

const router = Router();

router.post(
  '/bookings/hold',
  requireAuth,
  validate({ body: holdBookingSchema }),
  bookingController.holdSeats
);

router.get(
  '/bookings/my',
  requireAuth,
  validate({ query: listMyBookingsQuerySchema }),
  bookingController.listMyBookings
);

router.get(
  '/bookings/:id',
  requireAuth,
  validate({ params: bookingIdParamSchema }),
  bookingController.getBookingById
);

router.post(
  '/bookings/:id/confirm',
  requireAuth,
  validate({ params: bookingIdParamSchema }),
  bookingController.confirmBooking
);

router.post(
  '/bookings/:id/cancel',
  requireAuth,
  validate({ params: bookingIdParamSchema }),
  bookingController.cancelBooking
);

router.get(
  '/events/:eventId/availability',
  validate({ params: eventIdParamSchema }),
  bookingController.getEventAvailability
);

export default router;
