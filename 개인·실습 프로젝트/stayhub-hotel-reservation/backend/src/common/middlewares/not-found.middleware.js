import { AppError } from '../errors/app-error.js';

export const notFound = (request, response, next) => {
  next(
    new AppError(
      `${request.method} ${request.originalUrl} 경로를 찾을 수 없습니다.`,
      404,
    ),
  );
};
