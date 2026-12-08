import jwt from 'jsonwebtoken';

import { env } from '../../config/env.js';
import { User } from '../../modules/users/models/user.model.js';
import { AppError } from '../errors/app-error.js';
import { asyncHandler } from '../utils/async-handler.js';

const getBearerToken = (authorizationHeader) => {
  if (!authorizationHeader?.startsWith('Bearer ')) return null;
  return authorizationHeader.slice(7).trim();
};

export const authenticate = asyncHandler(async (request, response, next) => {
  const token = getBearerToken(request.headers.authorization);

  if (!token) {
    throw new AppError('로그인이 필요한 기능입니다.', 401);
  }

  const payload = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(payload.sub);

  if (!user) {
    throw new AppError('토큰의 사용자를 찾을 수 없습니다.', 401);
  }

  request.user = user;
  next();
});

export const authorize = (...allowedRoles) => (request, response, next) => {
  if (!request.user) {
    return next(new AppError('로그인이 필요한 기능입니다.', 401));
  }

  if (!allowedRoles.includes(request.user.role)) {
    return next(new AppError('이 기능을 사용할 권한이 없습니다.', 403));
  }

  return next();
};
