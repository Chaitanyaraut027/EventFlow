import { AppError, asyncHandler, sendSuccess } from '../../utils/errors.js';
import { bookingService } from './booking.service.js';

export const bookingController = {
  holdSeats: asyncHandler(async (req, res) => {
    const key = req.headers['idempotency-key'];
    if (typeof key !== 'string' || key.trim().length === 0 || key.length > 255) {
      throw new AppError('Idempotency-Key header is required (1-255 characters)', 400, 'MISSING_IDEMPOTENCY_KEY');
    }

    const result = await bookingService.holdSeats({
      customerId: req.auth.customerId,
      idempotencyKey: key.trim(),
      eventId: req.body.eventId,
      seatIds: req.body.seatIds,
      requestId: req.requestId,
    });
    return res.status(result.statusCode).json(result.body);
  }),

  confirmBooking: asyncHandler(async (req, res) => {
    const booking = await bookingService.confirmBooking(req.params.id, req.auth.customerId);
    return sendSuccess(res, 200, 'Booking confirmed successfully', booking);
  }),

  cancelBooking: asyncHandler(async (req, res) => {
    const booking = await bookingService.cancelBooking(req.params.id, req.auth.customerId);
    return sendSuccess(res, 200, 'Booking cancelled successfully', booking);
  }),

  getBookingById: asyncHandler(async (req, res) => {
    const booking = await bookingService.getBookingById(req.params.id, req.auth.customerId);
    return sendSuccess(res, 200, 'Booking retrieved successfully', booking);
  }),

  listMyBookings: asyncHandler(async (req, res) => {
    const { items, meta } = await bookingService.listMyBookings(req.auth.customerId, req.query);
    return sendSuccess(res, 200, 'Bookings retrieved successfully', items, meta);
  }),

  getEventAvailability: asyncHandler(async (req, res) => {
    const data = await bookingService.getEventAvailability(req.params.eventId);
    return sendSuccess(res, 200, 'Event seat availability retrieved successfully', data);
  }),
};
