import { config } from '../config';

export interface ParsedPayload {
  activityId: string;
  lineId: string;
  checkpointId: string;
  timestamp: number;
  nonce: string;
  sign: string;
}

const PAYLOAD_SEGMENTS = 6;
const ALLOWED_DRIFT = 5 * 60 * 1000;

export function parsePayload(raw: string): ParsedPayload {
  const parts = raw.split('|');
  if (parts.length < PAYLOAD_SEGMENTS) {
    throw new Error('二维码格式不正确');
  }

  const [activityId, lineId, checkpointId, timestamp, nonce, sign] = parts;
  if (activityId !== config.activityId) {
    throw new Error('活动已结束或二维码无效');
  }

  const ts = Number(timestamp);
  if (Number.isNaN(ts)) {
    throw new Error('二维码时间戳无效');
  }

  const delta = Date.now() - ts;
  if (Math.abs(delta) > ALLOWED_DRIFT) {
    throw new Error('二维码已过期，请重新扫码');
  }

  if (!sign) {
    throw new Error('缺少签名');
  }

  return {
    activityId,
    lineId,
    checkpointId,
    timestamp: ts,
    nonce,
    sign,
  };
}
