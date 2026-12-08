import { sendSuccess } from '../../../common/utils/api-response.js';
import { asyncHandler } from '../../../common/utils/async-handler.js';
import * as reviewService from '../services/review.service.js';

export const createReview = asyncHandler(async (request, response) => sendSuccess(response, {
  statusCode: 201, message: '후기를 등록했습니다.',
  data: { review: await reviewService.createReview(request.params.hotelId, request.user._id, request.body) },
}));
export const listReviews = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '후기 목록을 조회했습니다.', data: await reviewService.listReviews(request.params.hotelId, request.query),
}));
export const deleteReview = asyncHandler(async (request, response) => {
  await reviewService.deleteReview(request.params.reviewId, request.user._id);
  return sendSuccess(response, { message: '후기를 삭제했습니다.' });
});
