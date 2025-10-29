import { request } from './http';

export interface LineTicket {
  lineId: string;
  lineName: string;
  color: string;
  collectedAt: number;
}

export interface ProgressSummary {
  distinctLines: number;
  totalTickets: number;
  streakDays: number;
}

export interface ProgressResponse {
  lines: LineTicket[];
  summary: ProgressSummary;
  progress: {
    basic: { current: number; total: number };
    middle: { current: number; total: number };
    advanced: { current: number; total: number };
  };
}

export interface Voucher {
  id: string;
  level: 'L1' | 'L2' | 'L3';
  status: 'issued' | 'redeemed' | 'expired';
  code: string;
  issuedAt: number;
  redeemedAt?: number;
}

export interface CheckinRecord {
  id: string;
  lineName: string;
  checkpointName: string;
  submittedAt: number;
  status: 'submitted' | 'approved' | 'rejected';
}

export interface QrcodePayload {
  activityId: string;
  lineId: string;
  checkpointId: string;
  validUntil: number;
  nonce: string;
}

export interface UploadCredential {
  uploadUrl: string;
  fields: Record<string, string>;
  cosKey: string;
}

export function getProgress() {
  return request<ProgressResponse>({
    url: '/progress',
    method: 'GET',
  });
}

export function getVouchers() {
  return request<{ vouchers: Voucher[] }>({
    url: '/vouchers',
    method: 'GET',
  });
}

export function getRecentCheckins() {
  return request<{ items: CheckinRecord[] }>({
    url: '/checkins/recent',
    method: 'GET',
  });
}

export function resolveQrcode(payload: string) {
  return request<QrcodePayload>({
    url: '/qrcode/resolve',
    method: 'POST',
    data: { payload },
  });
}

export function getUploadCredential(fileName: string, mimeType: string) {
  return request<UploadCredential>({
    url: '/upload/presign',
    method: 'POST',
    data: { fileName, mimeType },
  });
}

export function submitCheckin(lineId: string, checkpointId: string, mediaKey: string) {
  return request<{ checkinId: string; status: string }>({
    url: '/checkin/submit',
    method: 'POST',
    data: { lineId, checkpointId, mediaKey },
  });
}
