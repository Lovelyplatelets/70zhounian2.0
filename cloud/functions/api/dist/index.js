"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.main = main;
const cloud_1 = require("./lib/cloud");
const http_1 = require("./utils/http");
const routes_1 = require("./routes");
const auth_1 = require("./services/auth");
const errors_1 = require("./utils/errors");
async function main(event, context) {
    const app = (0, cloud_1.initCloud)();
    const db = (0, cloud_1.getDb)();
    const parsedEvent = (0, http_1.parseEvent)(event);
    const path = normalizePath(parsedEvent.path);
    const route = matchRoute(parsedEvent.httpMethod, path);
    if (!route) {
        return (0, http_1.buildErrorResponse)((0, errors_1.notFound)('接口不存在'));
    }
    try {
        const body = parsedEvent.body ? JSON.parse(parsedEvent.body) : {};
        const token = parsedEvent.headers.authorization || parsedEvent.headers.Authorization;
        const user = (0, auth_1.verifyToken)(token);
        if (route.auth && !user) {
            throw (0, errors_1.unauthorized)();
        }
        if (route.roles && user && !route.roles.some((role) => user.roles.includes(role))) {
            throw (0, errors_1.unauthorized)('权限不足');
        }
        const matches = route.pattern.exec(path);
        const params = { match: matches };
        const ctx = {
            event: parsedEvent,
            app,
            db,
            user: user || undefined,
            params,
            query: parsedEvent.queryStringParameters || {},
            body,
        };
        const result = await route.handler(ctx);
        return (0, http_1.buildResponse)(200, result);
    }
    catch (error) {
        if (error instanceof SyntaxError) {
            return (0, http_1.buildErrorResponse)(new errors_1.AppError(400, 'BAD_JSON', '请求体必须是 JSON'));
        }
        return (0, http_1.buildErrorResponse)(error);
    }
}
function normalizePath(path) {
    if (!path) {
        return '/';
    }
    return path.replace(/^\/api/, '') || '/';
}
function matchRoute(method, path) {
    return routes_1.routes.find((route) => route.method === method.toUpperCase() && route.pattern.test(path));
}
function buildParams(matches) {
    if (!matches) {
        return {};
    }
    const params = {};
    params.__matches = matches;
    return params;
}
