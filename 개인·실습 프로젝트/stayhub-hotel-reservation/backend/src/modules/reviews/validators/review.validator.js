import { AppError } from '../../../common/errors/app-error.js';

export const validateCreateReview = (request, response, next) => {
  const { reservationId, rating, content } = request.body;
  const allowedFields = ['reservationId', 'rating', 'content'];
  const errors = [];
  Object.keys(request.body).forEach((field) => {
    if (!allowedFields.includes(field)) errors.push({ field, message: '허용되지 않은 입력값입니다.' });
  });
  if (typeof reservationId !== 'string' || !reservationId.trim()) errors.push({ field: 'reservationId', message: '예약을 선택해 주세요.' });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.push({ field: 'rating', message: '별점은 1~5 사이의 정수여야 합니다.' });
  if (typeof content !== 'string' || content.trim().length < 5 || content.trim().length > 1000) errors.push({ field: 'content', message: '후기는 5자 이상 1000자 이하로 입력해 주세요.' });
  if (errors.length) return next(new AppError('후기 입력값을 확인해 주세요.', 400, errors));
  return next();
};
