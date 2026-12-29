import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { imageService } from './image.service.js';

export const imageController = {
  addImage: asyncHandler(async (req, res) => {
    const result = await imageService.addImage({
      organizerId: req.auth.organizerId,
      eventId: req.params.eventId,
      idempotencyKey: req.idempotencyKey,
      data: req.body,
    });
    return res.status(result.statusCode).json(result.body);
  }),

  listImages: asyncHandler(async (req, res) => {
    const images = await imageService.listImages(req.params.eventId, req.auth?.organizerId);
    return sendSuccess(res, 200, 'Event images retrieved successfully', images);
  }),

  deleteImage: asyncHandler(async (req, res) => {
    await imageService.deleteImage(req.params.id, req.auth.organizerId);
    return sendSuccess(res, 200, 'Event image deleted successfully', null);
  }),
};
