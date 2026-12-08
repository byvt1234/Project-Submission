import { AppError } from '../../../common/errors/app-error.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateRequiredString = (value, field, label, errors) => {
  if (typeof value !== 'string' || !value.trim()) {
    errors.push({ field, message: `${label}은(는) 필수입니다.` });
  }
};

const rejectUnknownFields = (body, allowedFields, errors) => {
  Object.keys(body).forEach((field) => {
    if (!allowedFields.includes(field)) {
      errors.push({ field, message: '허용되지 않은 입력값입니다.' });
    }
  });
};

const throwIfInvalid = (errors) => {
  if (errors.length > 0) {
    throw new AppError('입력값을 확인해 주세요.', 400, errors);
  }
};

export const validateSignup = (request, response, next) => {
  const { name, email, password, phone } = request.body;
  const errors = [];

  rejectUnknownFields(request.body, ['name', 'email', 'password', 'phone'], errors);
  validateRequiredString(name, 'name', '이름', errors);
  validateRequiredString(email, 'email', '이메일', errors);
  validateRequiredString(password, 'password', '비밀번호', errors);

  if (typeof name === 'string' && name.trim().length > 50) {
    errors.push({ field: 'name', message: '이름은 50자 이하여야 합니다.' });
  }
  if (typeof email === 'string' && !emailPattern.test(email.trim())) {
    errors.push({ field: 'email', message: '올바른 이메일 형식이 아닙니다.' });
  }
  if (typeof password === 'string' && password.length < 8) {
    errors.push({ field: 'password', message: '비밀번호는 8자 이상이어야 합니다.' });
  }
  if (phone !== undefined && typeof phone !== 'string') {
    errors.push({ field: 'phone', message: '전화번호는 문자열이어야 합니다.' });
  }

  try {
    throwIfInvalid(errors);
    next();
  } catch (error) {
    next(error);
  }
};

export const validateLogin = (request, response, next) => {
  const { email, password } = request.body;
  const errors = [];

  rejectUnknownFields(request.body, ['email', 'password'], errors);
  validateRequiredString(email, 'email', '이메일', errors);
  validateRequiredString(password, 'password', '비밀번호', errors);

  if (typeof email === 'string' && !emailPattern.test(email.trim())) {
    errors.push({ field: 'email', message: '올바른 이메일 형식이 아닙니다.' });
  }

  try {
    throwIfInvalid(errors);
    next();
  } catch (error) {
    next(error);
  }
};
