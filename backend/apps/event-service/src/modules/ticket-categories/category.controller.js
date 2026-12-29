import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { categoryService } from './category.service.js';

export const categoryController = {
  createCategory: asyncHandler(async (req, res) => {
    const result = await categoryService.createCategory({
      organizerId: req.auth.organizerId,
      eventId: req.params.eventId,
      idempotencyKey: req.idempotencyKey,
      data: req.body,
    });
    return res.status(result.statusCode).json(result.body);
  }),

  listCategories: asyncHandler(async (req, res) => {
    const categories = await categoryService.listCategories(
      req.params.eventId,
      req.auth?.organizerId
    );
    return sendSuccess(res, 200, 'Ticket categories retrieved successfully', categories);
  }),

  updateCategory: asyncHandler(async (req, res) => {
    const category = await categoryService.updateCategory(
      req.params.id,
      req.auth.organizerId,
      req.body
    );
    return sendSuccess(res, 200, 'Ticket category updated successfully', category);
  }),

  deleteCategory: asyncHandler(async (req, res) => {
    const result = await categoryService.deleteCategory(req.params.id, req.auth.organizerId);
    const message = result.archived
      ? 'Ticket category archived successfully'
      : 'Ticket category deleted successfully';
    return sendSuccess(res, 200, message, result);
  }),
};
