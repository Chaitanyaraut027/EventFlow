import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { seatService } from './seat.service.js';

export const seatController = {
  createSeats: asyncHandler(async (req, res) => {
    const result = await seatService.createSeats({
      organizerId: req.auth.organizerId,
      venueId: req.params.venueId,
      idempotencyKey: req.idempotencyKey,
      payload: req.body,
    });
    return res.status(result.statusCode).json(result.body);
  }),

  listSeats: asyncHandler(async (req, res) => {
    const { items, meta } = await seatService.listSeats(req.params.venueId, req.query);
    return sendSuccess(res, 200, 'Seats retrieved successfully', items, meta);
  }),

  updateSeat: asyncHandler(async (req, res) => {
    const seat = await seatService.updateSeat(req.params.id, req.auth.organizerId, req.body);
    return sendSuccess(res, 200, 'Seat updated successfully', seat);
  }),

  deleteSeat: asyncHandler(async (req, res) => {
    await seatService.deleteSeat(req.params.id, req.auth.organizerId);
    return sendSuccess(res, 200, 'Seat deleted successfully', null);
  }),
};
