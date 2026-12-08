const normalizeError = (error) => {
  if (error.name === 'ValidationError') {
    return {
      statusCode: 400,
      message: '입력값이 올바르지 않습니다.',
      details: Object.values(error.errors).map((item) => ({
        field: item.path,
        message: item.message,
      })),
    };
  }

  if (error.name === 'CastError') {
    return {
      statusCode: 400,
      message: '올바르지 않은 데이터 식별자입니다.',
      details: [{ field: error.path, message: error.message }],
    };
  }

  if (error.code === 11000) {
    const fields = Object.keys(error.keyPattern ?? error.keyValue ?? {});
    return {
      statusCode: 409,
      message: '이미 사용 중인 값입니다.',
      details: fields.map((field) => ({
        field,
        message: `${field} 값이 이미 존재합니다.`,
      })),
    };
  }

  if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    return {
      statusCode: 401,
      message:
        error.name === 'TokenExpiredError'
          ? '로그인 토큰이 만료되었습니다.'
          : '유효하지 않은 로그인 토큰입니다.',
      details: null,
    };
  }

  return {
    statusCode: error.statusCode ?? 500,
    message: error.message || '서버 내부 오류가 발생했습니다.',
    details: error.details ?? null,
  };
};

export const errorHandler = (error, request, response, next) => {
  const normalized = normalizeError(error);

  if (normalized.statusCode >= 500) {
    console.error(error);
  }

  response.status(normalized.statusCode).json({
    success: false,
    message:
      normalized.statusCode >= 500
        ? '서버 내부 오류가 발생했습니다.'
        : normalized.message,
    errors: normalized.details,
  });
};
