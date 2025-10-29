"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parsePayload = parsePayload;
const crypto_1 = __importDefault(require("crypto"));
const errors_1 = require("../utils/errors");
const SIGN_SECRET = process.env.SIGN_SECRET || 'zhounian';
const ACTIVITY_ID = process.env.ACTIVITY_ID || 'ZHOUNIAN70';
const MAX_DRIFT = 5 * 60 * 1000;
function parsePayload(raw) {
    const parts = raw.split('|');
    if (parts.length < 6) {
        throw (0, errors_1.badRequest)('二维码格式错误');
    }
    const [activityId, lineId, checkpointId, ts, nonce, sign] = parts;
    const timestamp = Number(ts);
    if (activityId !== ACTIVITY_ID) {
        throw (0, errors_1.badRequest)('活动已结束');
    }
    if (Number.isNaN(timestamp)) {
        throw (0, errors_1.badRequest)('二维码时间无效');
    }
    if (Math.abs(Date.now() - timestamp) > MAX_DRIFT) {
        throw (0, errors_1.badRequest)('二维码已过期');
    }
    if (!verifySign({ activityId, lineId, checkpointId, ts: timestamp, nonce }, sign)) {
        throw (0, errors_1.badRequest)('二维码签名不合法');
    }
    return {
        activityId,
        lineId,
        checkpointId,
        ts: timestamp,
        nonce,
        sign,
    };
}
function verifySign(payload, sign) {
    const plain = `${payload.activityId}|${payload.lineId}|${payload.checkpointId}|${payload.ts}|${payload.nonce}`;
    const digest = crypto_1.default.createHmac('sha256', SIGN_SECRET).update(plain).digest('hex');
    return digest === sign;
}
