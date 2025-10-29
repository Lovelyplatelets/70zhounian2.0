import { initCloud, getDb } from './lib/cloud';
import { parseEvent, buildErrorResponse, buildResponse } from './utils/http';
import { routes } from './routes';
import { verifyToken } from './services/auth';
import { AppError, notFound, unauthorized } from './utils/errors';
import type { Handler, RequestContext } from './types';

export async function main(event: any, context: any) {
  const app = initCloud();
  const db = getDb();
  const parsedEvent = parseEvent(event);
  const path = normalizePath(parsedEvent.path);
  const route = matchRoute(parsedEvent.httpMethod, path);

  if (!route) {
    return buildErrorResponse(notFound('接口不存在'));
  }

  try {
    const body = parsedEvent.body ? JSON.parse(parsedEvent.body) : {};
    const token = parsedEvent.headers.authorization || parsedEvent.headers.Authorization;
    const user = verifyToken(token);
    if (route.auth && !user) {
      throw unauthorized();
    }
    if (route.roles && user && !route.roles.some((role) => user.roles.includes(role))) {
      throw unauthorized('权限不足');
    }

    const matches = route.pattern.exec(path);
    const params = { match: matches };

    const ctx: RequestContext = {
      event: parsedEvent,
      app,
      db,
      user: user || undefined,
      params,
      query: parsedEvent.queryStringParameters || {},
      body,
    };

    const result = await route.handler(ctx);
    return buildResponse(200, result);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return buildErrorResponse(new AppError(400, 'BAD_JSON', '请求体必须是 JSON'));
    }
    return buildErrorResponse(error as Error);
  }
}

function normalizePath(path: string) {
  if (!path) {
    return '/';
  }
  return path.replace(/^\/api/, '') || '/';
}

function matchRoute(method: string, path: string) {
  return routes.find((route) => route.method === method.toUpperCase() && route.pattern.test(path));
}

function buildParams(matches: RegExpExecArray | null) {
  if (!matches) {
    return {};
  }
  const params: Record<string, string> = {};
  params.__matches = matches as unknown as any;
  return params;
}
