export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function badRequest(message: string) {
  return new AppError(400, 'BAD_REQUEST', message);
}

export function unauthorized(message = '未登录') {
  return new AppError(401, 'UNAUTHORIZED', message);
}

export function forbidden(message = '无访问权限') {
  return new AppError(403, 'FORBIDDEN', message);
}

export function notFound(message = '未找到资源') {
  return new AppError(404, 'NOT_FOUND', message);
}
