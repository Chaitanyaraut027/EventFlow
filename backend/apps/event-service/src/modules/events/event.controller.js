import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { eventService } from './event.service.js';

export const eventController = {
  createEvent: asyncHandler(async (req, res) => {
    const result = await eventService.createEvent({
      organizerId: req.auth.organizerId,
      idempotencyKey: req.idempotencyKey,
      data: req.body,
    });
    return res.status(result.statusCode).json(result.body);
  }),

  listEvents: asyncHandler(async (req, res) => {
    const { items, meta } = await eventService.listEvents(req.query, req.auth?.organizerId);
    return sendSuccess(res, 200, 'Events retrieved successfully', items, meta);
  }),

  getEventById: asyncHandler(async (req, res) => {
    const event = await eventService.getEventById(req.params.id, req.auth?.organizerId);
    return sendSuccess(res, 200, 'Event retrieved successfully', event);
  }),

  updateEvent: asyncHandler(async (req, res) => {
    const event = await eventService.updateEvent(req.params.id, req.auth.organizerId, req.body);
    return sendSuccess(res, 200, 'Event updated successfully', event);
  }),

  deleteEvent: asyncHandler(async (req, res) => {
    await eventService.deleteEvent(req.params.id, req.auth.organizerId);
    return sendSuccess(res, 200, 'Event deleted successfully', null);
  }),

  publishEvent: asyncHandler(async (req, res) => {
    const event = await eventService.publishEvent(req.params.id, req.auth.organizerId);
    return sendSuccess(res, 200, 'Event published successfully', event);
  }),

  cancelEvent: asyncHandler(async (req, res) => {
    const event = await eventService.cancelEvent(req.params.id, req.auth.organizerId);
    return sendSuccess(res, 200, 'Event cancelled successfully', event);
  }),
};
