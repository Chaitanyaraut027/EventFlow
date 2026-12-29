import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { venueService } from './venue.service.js';

export const venueController = {
  createVenue: asyncHandler(async (req, res) => {
    const result = await venueService.createVenue({
      organizerId: req.auth.organizerId,
      idempotencyKey: req.idempotencyKey,
      data: req.body,
    });
    return res.status(result.statusCode).json(result.body);
  }),

  listVenues: asyncHandler(async (req, res) => {
    const { items, meta } = await venueService.listVenues(req.query);
    return sendSuccess(res, 200, 'Venues retrieved successfully', items, meta);
  }),

  getVenueById: asyncHandler(async (req, res) => {
    const venue = await venueService.getVenueById(req.params.id);
    return sendSuccess(res, 200, 'Venue retrieved successfully', venue);
  }),

  updateVenue: asyncHandler(async (req, res) => {
    const venue = await venueService.updateVenue(req.params.id, req.auth.organizerId, req.body);
    return sendSuccess(res, 200, 'Venue updated successfully', venue);
  }),

  deleteVenue: asyncHandler(async (req, res) => {
    await venueService.deleteVenue(req.params.id, req.auth.organizerId);
    return sendSuccess(res, 200, 'Venue deleted successfully', null);
  }),
};
