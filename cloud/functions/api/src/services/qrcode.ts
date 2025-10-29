import crypto from 'crypto';
import { badRequest } from '../utils/errors';

interface Payload {
  activityId: string;
  lineId: string;
  checkpointId: string;
  ts: number;
  nonce: string;
  sign: string;
}

const SIGN_SECRET = process.env.SIGN_SECRET || 'zhounian';
const ACTIVITY_ID = process.env.ACTIVITY_ID || 'ZHOUNIAN70';
const MAX_DRIFT = 5 * 60 * 1000;

export function parsePayload(raw: string): Payload {
  const parts = raw.split('|');
  if (parts.length < 6) {
    throw badRequest('二维码格式错误');
  }
  const [activityId, lineId, checkpointId, ts, nonce, sign] = parts;
  const timestamp = Number(ts);
  if (activityId !== ACTIVITY_ID) {
    throw badRequest('活动已结束');
  }
  if (Number.isNaN(timestamp)) {
    throw badRequest('二维码时间无效');
  }
  if (Math.abs(Date.now() - timestamp) > MAX_DRIFT) {
    throw badRequest('二维码已过期');
  }
  if (!verifySign({ activityId, lineId, checkpointId, ts: timestamp, nonce }, sign)) {
    throw badRequest('二维码签名不合法');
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

function verifySign(payload: Omit<Payload, 'sign'>, sign: string) {
  const plain = `${payload.activityId}|${payload.lineId}|${payload.checkpointId}|${payload.ts}|${payload.nonce}`;
  const digest = crypto.createHmac('sha256', SIGN_SECRET).update(plain).digest('hex');
  return digest === sign;
}
