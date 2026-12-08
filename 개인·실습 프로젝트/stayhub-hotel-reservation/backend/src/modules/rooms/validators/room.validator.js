import { AppError } from '../../../common/errors/app-error.js';

const allowedFields = ['name', 'description', 'pricePerNight', 'capacity', 'totalRooms', 'images', 'amenities', 'isActive'];
const validateBody = (body, isCreate) => {
  const errors = [];
  Object.keys(body).forEach((field) => {
    if (!allowedFields.includes(field)) errors.push({ field, message: '허용되지 않은 입력값입니다.' });
  });
  if (isCreate && (typeof body.name !== 'string' || !body.name.trim())) errors.push({ field: 'name', message: '객실명은 필수입니다.' });
  if (isCreate && (!Number.isFinite(body.pricePerNight) || body.pricePerNight < 0)) errors.push({ field: 'pricePerNight', message: '1박 가격은 0 이상의 숫자여야 합니다.' });
  if (isCreate && (!Number.isInteger(body.capacity?.adults) || body.capacity.adults < 1)) errors.push({ field: 'capacity.adults', message: '성인 수용 인원은 1명 이상이어야 합니다.' });
  if (body.totalRooms !== undefined && (!Number.isInteger(body.totalRooms) || body.totalRooms < 1)) errors.push({ field: 'totalRooms', message: '객실 수는 1개 이상이어야 합니다.' });
  if (body.pricePerNight !== undefined && (!Number.isFinite(body.pricePerNight) || body.pricePerNight < 0)) errors.push({ field: 'pricePerNight', message: '1박 가격은 0 이상의 숫자여야 합니다.' });
  ['images', 'amenities'].forEach((field) => {
    if (body[field] !== undefined && (!Array.isArray(body[field]) || body[field].some((item) => typeof item !== 'string'))) errors.push({ field, message: `${field} 값은 문자열 배열이어야 합니다.` });
  });
  if (errors.length) throw new AppError('객실 입력값을 확인해 주세요.', 400, errors);
};
const runValidation = (isCreate) => (request, response, next) => {
  try { validateBody(request.body, isCreate); next(); } catch (error) { next(error); }
};
export const validateCreateRoom = runValidation(true);
export const validateUpdateRoom = runValidation(false);
