import { sendSuccess } from '../../../common/utils/api-response.js';
import { asyncHandler } from '../../../common/utils/async-handler.js';
import * as authService from '../services/auth.service.js';

export const signup = asyncHandler(async (request, response) => {
  const data = await authService.signup(request.body);
  return sendSuccess(response, {
    statusCode: 201,
    message: '회원가입이 완료되었습니다.',
    data,
  });
});

export const login = asyncHandler(async (request, response) => {
  const data = await authService.login(request.body);
  return sendSuccess(response, {
    message: '로그인했습니다.',
    data,
  });
});

export const getMe = (request, response) =>
  sendSuccess(response, {
    message: '현재 사용자 정보를 조회했습니다.',
    data: { user: request.user.toPublicJSON() },
  });

export const logout = (request, response) =>
  sendSuccess(response, {
    message: '로그아웃했습니다. 클라이언트에 저장된 토큰을 삭제해 주세요.',
  });
