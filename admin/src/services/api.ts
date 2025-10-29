import { request, setToken, clearToken } from './http';

export async function adminLoginApi(account: string, password: string) {
  const data = await request<{ token: string; user: any }>({
    url: '/auth/adminLogin',
    method: 'POST',
    body: { account, password },
  });
  setToken(data.token);
  return data;
}

export function logoutApi() {
  clearToken();
}

export function fetchAuditCheckins() {
  return request<{ items: any[] }>({
    url: '/audit/checkins',
  });
}

export function auditCheckin(checkinId: string, action: 'pass' | 'reject') {
  return request({
    url: `/audit/${checkinId}/${action}`,
    method: 'POST',
  });
}

export function fetchRecentCheckins() {
  return request<{ items: any[] }>({
    url: '/checkins/recent',
  });
}

export function verifyVoucherApi(code: string) {
  return request({
    url: '/redeem/verify',
    method: 'POST',
    body: { code },
  });
}

export function confirmVoucherApi(code: string) {
  return request({
    url: '/redeem/confirm',
    method: 'POST',
    body: { code },
  });
}

export function fetchOpsLines() {
  return request<{ items: any[] }>({
    url: '/ops/lines',
  });
}

export function saveOpsLine(payload: Record<string, any>) {
  return request({
    url: '/ops/lines',
    method: 'POST',
    body: payload,
  });
}

export function fetchInventory() {
  return request<{ items: any[] }>({
    url: '/ops/inventory',
  });
}
