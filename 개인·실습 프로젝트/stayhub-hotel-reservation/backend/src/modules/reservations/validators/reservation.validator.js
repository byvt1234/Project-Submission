import { AppError } from '../../../common/errors/app-error.js';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const isValidDate = (value) => {
  if (typeof value !== 'string' || !datePattern.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

const validateDates = (checkIn, checkOut, errors) => {
  if (!isValidDate(checkIn)) errors.push({ field: 'checkIn', message: '체크인은 YYYY-MM-DD 형식이어야 합니다.' });
  if (!isValidDate(checkOut)) errors.push({ field: 'checkOut', message: '체크아웃은 YYYY-MM-DD 형식이어야 합니다.' });
  if (isValidDate(checkIn) && isValidDate(checkOut) && checkOut <= checkIn) {
    errors.push({ field: 'checkOut', message: '체크아웃은 체크인 이후여야 합니다.' });
  }
};

const validateGuests = (adults, children, errors) => {
  if (!Number.isInteger(adults) || adults < 1) errors.push({ field: 'guests.adults', message: '성인 인원은 1명 이상이어야 합니다.' });
  if (!Number.isInteger(children) || children < 0) errors.push({ field: 'guests.children', message: '아동 인원은 0명 이상이어야 합니다.' });
};

export const validateAvailability = (request, response, next) => {
  const errors = [];
  validateDates(request.query.checkIn, request.query.checkOut, errors);
  if (request.query.adults !== undefined || request.query.children !== undefined) {
    const adults = Number(request.query.adults);
    const children = Number(request.query.children ?? 0);
    validateGuests(adults, children, errors);
    request.availabilityGuests = { adults, children };
  }
  if (errors.length) return next(new AppError('예약 가능 여부 조회값을 확인해 주세요.', 400, errors));
  return next();
};

export const validateCreateReservation = (request, response, next) => {
  const allowedFields = ['roomId', 'checkIn', 'checkOut', 'guests'];
  const errors = [];
  Object.keys(request.body).forEach((field) => {
    if (!allowedFields.includes(field)) errors.push({ field, message: '허용되지 않은 입력값입니다.' });
  });
  if (typeof request.body.roomId !== 'string' || !request.body.roomId.trim()) errors.push({ field: 'roomId', message: '객실은 필수입니다.' });
  validateDates(request.body.checkIn, request.body.checkOut, errors);
  validateGuests(request.body.guests?.adults, request.body.guests?.children ?? 0, errors);
  if (errors.length) return next(new AppError('예약 입력값을 확인해 주세요.', 400, errors));
  return next();
};
