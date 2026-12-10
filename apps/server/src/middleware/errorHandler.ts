// Единый формат ошибок API: { error: { code, message } }.
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
  static badRequest(code: string, message: string): ApiError { return new ApiError(400, code, message); }
  static unauthorized(message = 'Unauthorized'): ApiError { return new ApiError(401, 'UNAUTHORIZED', message); }
  static notFound(message = 'Not found'): ApiError { return new ApiError(404, 'NOT_FOUND', message); }
  static tooManyRequests(message = 'Too many requests'): ApiError { return new ApiError(429, 'RATE_LIMITED', message); }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}
