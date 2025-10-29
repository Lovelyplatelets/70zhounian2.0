import type { HttpResponse, RequestEvent } from '../types';
import { AppError } from './errors';

export function parseEvent(event: any): RequestEvent {
  return {
    path: event.path || '/',
    httpMethod: (event.httpMethod || 'GET').toUpperCase(),
    headers: normalizeHeaders(event.headers || {}),
    queryStringParameters: event.queryStringParameters || {},
    body: event.body,
  };
}

export function buildResponse(statusCode: number, data: unknown): HttpResponse {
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

export function buildErrorResponse(error: Error): HttpResponse {
  if (error instanceof AppError) {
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

function normalizeHeaders(headers: Record<string, string>) {
  const normalized: Record<string, string> = {};
  Object.keys(headers).forEach((key) => {
    normalized[key.toLowerCase()] = headers[key];
  });
  return normalized;
}
