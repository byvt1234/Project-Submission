const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export const apiFetch = async (path, options = {}) => {
  const { token, headers, body, ...fetchOptions } = options;
  const requestHeaders = new Headers(headers);

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (token) requestHeaders.set('Authorization', `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      headers: requestHeaders,
      body:
        body === undefined || body instanceof FormData
          ? body
          : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      '백엔드 서버에 연결할 수 없습니다. 서버 실행 상태를 확인해 주세요.',
    );
  }

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(result?.message || '요청을 처리하지 못했습니다.', {
      status: response.status,
      errors: result?.errors,
    });
  }

  return result;
};

export { API_BASE_URL };
