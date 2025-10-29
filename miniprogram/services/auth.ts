import { isMockMode } from '../config';
import { request } from './http';

const TOKEN_KEY = 'ZHOUNIAN_TOKEN';
const USER_KEY = 'ZHOUNIAN_USER';

export interface UserProfile {
  id: string;
  nickName: string;
  roles: string[];
}

interface LoginResponse {
  token: string;
  user: UserProfile;
}

export async function ensureLogin(): Promise<string> {
  const cached = getToken();
  if (cached) {
    return cached;
  }

  const code = await wxLogin();
  const payload = isMockMode
    ? { mockOpenId: `mock-user-${Date.now()}` }
    : { code };

  const result = await request<LoginResponse>({
    url: '/auth/login',
    method: 'POST',
    data: payload,
    skipAuth: true,
  });

  wx.setStorageSync(TOKEN_KEY, result.token);
  wx.setStorageSync(USER_KEY, result.user);
  return result.token;
}

export function getToken(): string | undefined {
  return wx.getStorageSync(TOKEN_KEY);
}

export function getUserProfile(): UserProfile | null {
  return wx.getStorageSync(USER_KEY) || null;
}

async function wxLogin(): Promise<string> {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => {
        if (res.code) {
          resolve(res.code);
        } else {
          reject(new Error('登录失败'));
        }
      },
      fail: reject,
    });
  });
}
