export const sendSuccess = (
  response,
  { statusCode = 200, message = '요청을 처리했습니다.', data = null } = {},
) => response.status(statusCode).json({
  success: true,
  message,
  data,
});
