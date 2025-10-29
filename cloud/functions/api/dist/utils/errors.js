"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
exports.badRequest = badRequest;
exports.unauthorized = unauthorized;
exports.forbidden = forbidden;
exports.notFound = notFound;
class AppError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
    }
}
exports.AppError = AppError;
function badRequest(message) {
    return new AppError(400, 'BAD_REQUEST', message);
}
function unauthorized(message = '未登录') {
    return new AppError(401, 'UNAUTHORIZED', message);
}
function forbidden(message = '无访问权限') {
    return new AppError(403, 'FORBIDDEN', message);
}
function notFound(message = '未找到资源') {
    return new AppError(404, 'NOT_FOUND', message);
}
