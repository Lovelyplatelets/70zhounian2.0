"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseEvent = parseEvent;
exports.buildResponse = buildResponse;
exports.buildErrorResponse = buildErrorResponse;
const errors_1 = require("./errors");
function parseEvent(event) {
    return {
        path: event.path || '/',
        httpMethod: (event.httpMethod || 'GET').toUpperCase(),
        headers: normalizeHeaders(event.headers || {}),
        queryStringParameters: event.queryStringParameters || {},
        body: event.body,
    };
}
function buildResponse(statusCode, data) {
    return {
        statusCode,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({
            code: 0,
            data,
        }),
    };
}
function buildErrorResponse(error) {
    if (error instanceof errors_1.AppError) {
        return {
            statusCode: error.statusCode,
            headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
            body: JSON.stringify({
                code: error.code,
                message: error.message,
            }),
        };
    }
    console.error('[api] unhandled error', error);
    return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({
            code: 'INTERNAL_ERROR',
            message: '系统繁忙，请稍后再试',
        }),
    };
}
function normalizeHeaders(headers) {
    const normalized = {};
    Object.keys(headers).forEach((key) => {
        normalized[key.toLowerCase()] = headers[key];
    });
    return normalized;
}
