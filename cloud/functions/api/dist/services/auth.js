"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
exports.adminLogin = adminLogin;
exports.signToken = signToken;
exports.verifyToken = verifyToken;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const uuid_1 = require("uuid");
const errors_1 = require("../utils/errors");
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'dev-secret';
const TOKEN_TTL = Number(process.env.TOKEN_TTL || 86400);
async function login(ctx) {
    const { code, mockOpenId } = ctx.body;
    if (!code && !mockOpenId) {
        throw (0, errors_1.badRequest)('missing login credential');
    }
    const openId = await resolveOpenId(code, mockOpenId);
    const users = ctx.db.collection('users');
    const { data } = await users.doc(openId).get();
    let profile = data === null || data === void 0 ? void 0 : data[0];
    if (!profile) {
        const nickName = `Passenger${openId.slice(-4)}`;
        await users.add({
            _id: openId,
            nickName,
            roles: ['user'],
            createdAt: Date.now(),
        });
        profile = { _id: openId, nickName, roles: ['user'] };
    }
    const roles = profile.roles || ['user'];
    const token = signToken({ id: openId, roles });
    return {
        token,
        user: {
            id: openId,
            nickName: profile.nickName || `Passenger${openId.slice(-4)}`,
            roles,
        },
    };
}
async function adminLogin(ctx) {
    var _a;
    const { account, password } = ctx.body;
    if (!account || !password) {
        throw (0, errors_1.badRequest)('missing account or password');
    }
    const users = ctx.db.collection('users');
    const { data } = await users.doc(account).get();
    const record = data === null || data === void 0 ? void 0 : data[0];
    const hasRole = (_a = record === null || record === void 0 ? void 0 : record.roles) === null || _a === void 0 ? void 0 : _a.some((role) => ['auditor', 'redeemer', 'ops'].includes(role));
    if (!record || !hasRole) {
        throw (0, errors_1.unauthorized)('account not found or role restricted');
    }
    const storedPassword = record.password || process.env.ADMIN_PASSWORD;
    if (storedPassword && storedPassword !== password) {
        throw (0, errors_1.unauthorized)('incorrect password');
    }
    const token = signToken({ id: account, roles: record.roles });
    return {
        token,
        user: {
            id: account,
            nickName: record.nickName || account,
            roles: record.roles,
        },
    };
}
function signToken(user) {
    return jsonwebtoken_1.default.sign({
        sub: user.id,
        roles: user.roles,
    }, TOKEN_SECRET, { expiresIn: TOKEN_TTL });
}
function verifyToken(token) {
    if (!token) {
        return null;
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token.replace('Bearer ', ''), TOKEN_SECRET);
        return {
            id: decoded.sub,
            roles: decoded.roles || ['user'],
        };
    }
    catch (error) {
        return null;
    }
}
async function resolveOpenId(code, mockOpenId) {
    if (process.env.DEV_BYPASS_LOGIN === 'true') {
        return mockOpenId || `mock-${(0, uuid_1.v4)()}`;
    }
    if (!code) {
        throw (0, errors_1.badRequest)('code is required');
    }
    // TODO: call WeChat API to exchange real openId. For MVP we echo the code.
    return code;
}
