import { AppError } from '../../../common/errors/app-error.js';

const allowedFields = [
  'name', 'region', 'address', 'description', 'images', 'amenities', 'isActive',
];
const requiredFields = ['name', 'region', 'address', 'description'];

const validateBody = (body, isCreate) => {
  const errors = [];
  Object.keys(body).forEach((field) => {
    if (!allowedFields.includes(field)) errors.push({ field, message: '허용되지 않은 입력값입니다.' });
  });
  if (isCreate) {
    requiredFields.forEach((field) => {
      if (typeof body[field] !== 'string' || !body[field].trim()) {
        errors.push({ field, message: `${field} 값은 필수입니다.` });
      }
    });
  }
  ['name', 'region', 'address', 'description'].forEach((field) => {
    if (body[field] !== undefined && (typeof body[field] !== 'string' || !body[field].trim())) {
      errors.push({ field, message: `${field} 값은 비어 있을 수 없습니다.` });
    }
  });
  ['images', 'amenities'].forEach((field) => {
    if (body[field] !== undefined && (!Array.isArray(body[field]) || body[field].some((item) => typeof item !== 'string'))) {
      errors.push({ field, message: `${field} 값은 문자열 배열이어야 합니다.` });
    }
  });
  if (errors.length) throw new AppError('호텔 입력값을 확인해 주세요.', 400, errors);
};

const runValidation = (isCreate) => (request, response, next) => {
  try { validateBody(request.body, isCreate); next(); } catch (error) { next(error); }
};

export const validateCreateHotel = runValidation(true);
export const validateUpdateHotel = runValidation(false);
