declare const __API_BASE__: string;
const API_BASE: string = (window as any).__API_BASE__ ?? '/api';
const TOKEN_KEY = 'ZHOUNIAN_ADMIN_TOKEN';

interface RequestOptions {
  url: string;
  method?: string;
  body?: any;
}

export async function request<T>(options: RequestOptions): Promise<T> {
  const res = await fetch(`${API_BASE}${options.url}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    body: options.method && options.method !== 'GET' ? JSON.stringify(options.body || {}) : undefined,
  });
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.message || '请求失败');
  }
  return payload.data;
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

